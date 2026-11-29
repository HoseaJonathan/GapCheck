import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import { LOGIN_MAX_FAILURES } from '../config.js';
import User from '../models/User.js';
import { resetLoginLimiter } from '../services/loginLimiter.js';
import { seed } from '../seed/seed.js';
import { setupTestDb, login } from './helpers.js';

const { app } = setupTestDb(seed);
beforeEach(() => resetLoginLimiter());

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

describe('POST /me/password/verify', () => {
  it('answers 204 for the right password and 400 wrong_password otherwise', async () => {
    const token = await login(app, 'nadia@gapcheck.test');
    const ok = await request(app).post('/me/password/verify').set(bearer(token)).send({ current_password: 'password123' });
    assert.equal(ok.status, 204);
    const bad = await request(app).post('/me/password/verify').set(bearer(token)).send({ current_password: 'nope-nope' });
    assert.equal(bad.status, 400, 'not 401: the client reads 401 as "session over"');
    assert.equal(bad.body.reason, 'wrong_password');
  });

  it('needs a login and a string password', async () => {
    assert.equal((await request(app).post('/me/password/verify').send({ current_password: 'password123' })).status, 401);
    const token = await login(app, 'nadia@gapcheck.test');
    for (const body of [{}, { current_password: '' }, { current_password: { $ne: null } }]) {
      const res = await request(app).post('/me/password/verify').set(bearer(token)).send(body);
      assert.equal(res.status, 400);
      assert.equal(res.body.reason, 'missing_current_password');
    }
  });

  it('locks out after too many wrong guesses, like login', async () => {
    const token = await login(app, 'nadia@gapcheck.test');
    for (let i = 0; i < LOGIN_MAX_FAILURES; i += 1) {
      await request(app).post('/me/password/verify').set(bearer(token)).send({ current_password: 'wrong-guess' });
    }
    const locked = await request(app).post('/me/password/verify').set(bearer(token)).send({ current_password: 'password123' });
    assert.equal(locked.status, 429);
  });
});

describe('POST /me/password', () => {
  it('rejects a wrong current password, a short new one, and an unchanged one', async () => {
    const token = await login(app, 'nadia@gapcheck.test');
    const wrong = await request(app).post('/me/password').set(bearer(token))
      .send({ current_password: 'nope-nope', new_password: 'brand-new-pass' });
    assert.equal(wrong.body.reason, 'wrong_password');
    const short = await request(app).post('/me/password').set(bearer(token))
      .send({ current_password: 'password123', new_password: 'short' });
    assert.equal(short.body.reason, 'validation_failed');
    const same = await request(app).post('/me/password').set(bearer(token))
      .send({ current_password: 'password123', new_password: 'password123' });
    assert.equal(same.body.reason, 'same_password');
  });

  it('changes the password, keeps this session, and signs out the others', async () => {
    const mine = await login(app, 'nadia@gapcheck.test');
    const other = await login(app, 'nadia@gapcheck.test');

    const res = await request(app).post('/me/password').set(bearer(mine))
      .send({ current_password: 'password123', new_password: 'brand-new-pass' });
    assert.equal(res.status, 204);

    assert.equal((await request(app).get('/me').set(bearer(mine))).status, 200, 'the changing session stays');
    const revoked = await request(app).get('/me').set(bearer(other));
    assert.equal(revoked.status, 401);
    assert.equal(revoked.body.reason, 'session_revoked');

    const oldLogin = await request(app).post('/auth/login').send({ email: 'nadia@gapcheck.test', password: 'password123' });
    assert.equal(oldLogin.status, 401);
    const newLogin = await request(app).post('/auth/login').send({ email: 'nadia@gapcheck.test', password: 'brand-new-pass' });
    assert.equal(newLogin.status, 200);
    assert.match((await User.findOne({ email: 'nadia@gapcheck.test' })).password_hash, /^\$2[aby]\$/);
  });
});
