import { test, describe, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

import { runBatch } from '../judge/judge0Client.js';
import { JudgeUnavailableError } from '../judge/errors.js';

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const unb64 = (s) => Buffer.from(s, 'base64').toString('utf8');

/**
 * Minimal stand-in for Judge0's batch API. `polls` is a list of per-poll answers:
 * each is an array of { statusId, stdout?, stderr? } in token order.
 */
function fakeJudge0({ polls = [], postStatus = 201, postBody } = {}) {
  const seen = { posts: [], gets: [], headers: [] };
  let poll = 0;
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      seen.headers.push(req.headers);
      const url = new URL(req.url, 'http://x');
      res.setHeader('Content-Type', 'application/json');
      if (req.method === 'POST' && url.pathname === '/submissions/batch') {
        const parsed = JSON.parse(body);
        seen.posts.push({ query: url.searchParams, body: parsed });
        res.statusCode = postStatus;
        return res.end(JSON.stringify(postBody ?? parsed.submissions.map((_, i) => ({ token: `t${i}` }))));
      }
      if (req.method === 'GET' && url.pathname === '/submissions/batch') {
        seen.gets.push(url.searchParams);
        const answer = polls[Math.min(poll, polls.length - 1)];
        poll += 1;
        const tokens = url.searchParams.get('tokens').split(',');
        return res.end(JSON.stringify({
          submissions: tokens.map((token, i) => ({
            token,
            status: { id: answer[i].statusId, description: 'x' },
            stdout: answer[i].stdout == null ? null : b64(answer[i].stdout),
            stderr: answer[i].stderr == null ? null : b64(answer[i].stderr),
            compile_output: null,
            message: null,
            time: answer[i].time ?? '0.021',
            memory: answer[i].memory ?? 30120,
          })),
        }));
      }
      res.statusCode = 404;
      return res.end('{}');
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ url: `http://127.0.0.1:${server.address().port}`, seen, close: () => server.close() });
    });
  });
}

const servers = [];
async function judge0(options) {
  const s = await fakeJudge0(options);
  servers.push(s);
  return s;
}
after(() => servers.forEach((s) => s.close()));

const programs = [{ source_code: 'console.log("Ayu ✓")', stdin: '[]' }, { source_code: 'x', stdin: '{"a":1}' }];

describe('runBatch', () => {
  test('sends base64 programs with the language, polls until done, keeps token order', async () => {
    const j = await judge0({
      polls: [
        [{ statusId: 2 }, { statusId: 1 }],
        [{ statusId: 3, stdout: 'Ayu ✓\n' }, { statusId: 11, stderr: 'ReferenceError: x is not defined' }],
      ],
    });
    const { runs, tokens } = await runBatch(programs, { url: j.url, languageId: 1063, pollMs: 10 });

    const [post] = j.seen.posts;
    assert.equal(post.query.get('base64_encoded'), 'true');
    assert.deepEqual(post.body.submissions.map((s) => s.language_id), [1063, 1063]);
    assert.equal(unb64(post.body.submissions[0].source_code), 'console.log("Ayu ✓")');
    assert.equal(unb64(post.body.submissions[1].stdin), '{"a":1}');
    assert.ok(!('expected_output' in post.body.submissions[0]), 'expected output stays on the server');

    assert.deepEqual(tokens, ['t0', 't1']);
    assert.equal(j.seen.gets.length, 2);
    assert.equal(j.seen.gets[0].get('tokens'), 't0,t1');
    assert.equal(j.seen.gets[0].get('base64_encoded'), 'true');
    assert.equal(runs[0].statusId, 3);
    assert.equal(runs[0].stdout, 'Ayu ✓\n');
    assert.equal(runs[0].timeSec, 0.021);
    assert.equal(runs[0].memoryKb, 30120);
    assert.equal(runs[1].statusId, 11);
    assert.equal(runs[1].stderr, 'ReferenceError: x is not defined');
    assert.equal(runs[1].stdout, '');
  });

  test('extra headers are sent on every request', async () => {
    const j = await judge0({ polls: [[{ statusId: 3, stdout: '' }, { statusId: 3, stdout: '' }]] });
    await runBatch(programs, { url: j.url, languageId: 1063, headers: { 'X-Auth-Token': 'secret' }, pollMs: 10 });
    assert.ok(j.seen.headers.length >= 2);
    assert.ok(j.seen.headers.every((h) => h['x-auth-token'] === 'secret'));
  });

  test('never finishing -> JudgeUnavailableError at the deadline', async () => {
    const j = await judge0({ polls: [[{ statusId: 2 }, { statusId: 2 }]] });
    const t0 = Date.now();
    await assert.rejects(runBatch(programs, { url: j.url, languageId: 1063, deadlineMs: 500, pollMs: 20 }), JudgeUnavailableError);
    assert.ok(Date.now() - t0 < 2000);
  });

  test('partly finished at the deadline -> error, never a partial result', async () => {
    const j = await judge0({ polls: [[{ statusId: 3, stdout: '[]' }, { statusId: 2 }]] });
    await assert.rejects(runBatch(programs, { url: j.url, languageId: 1063, deadlineMs: 300, pollMs: 20 }), JudgeUnavailableError);
  });

  test('unreachable Judge0 -> JudgeUnavailableError', async () => {
    await assert.rejects(runBatch(programs, { url: 'http://127.0.0.1:1', languageId: 1063, pollMs: 10 }), JudgeUnavailableError);
  });

  test('POST answered with 500 -> JudgeUnavailableError', async () => {
    const j = await judge0({ postStatus: 500, postBody: { error: 'boom' } });
    await assert.rejects(runBatch(programs, { url: j.url, languageId: 1063, pollMs: 10 }), JudgeUnavailableError);
  });

  test('a rejected element in the batch -> JudgeUnavailableError', async () => {
    const j = await judge0({ postBody: [{ token: 't0' }, { language_id: ['language with id 1063 doesn\'t exist'] }] });
    await assert.rejects(runBatch(programs, { url: j.url, languageId: 1063, pollMs: 10 }), JudgeUnavailableError);
  });
});
