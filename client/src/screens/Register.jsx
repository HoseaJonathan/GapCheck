import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import GuestHeader from '../components/GuestHeader.jsx';
import { useI18n } from '../i18n/index.jsx';

const EMPTY = { username: '', email: '', password: '', confirm: '' };

/**
 * Mirrors the server rules in routes/auth.js so most mistakes are caught before a request.
 * The server checks again: these messages are a convenience, not the enforcement.
 */
function validate(f, t) {
  const errors = {};
  const username = f.username.trim();
  if (username.length < 3 || username.length > 30) errors.username = t('v.usernameLen');
  else if (!/^[a-zA-Z0-9_.-]+$/.test(username)) errors.username = t('v.usernameChars');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) errors.email = t('v.email');
  if (f.password.length < 8) errors.password = t('v.passwordMin');
  // bcrypt reads only 72 bytes, so the server refuses anything longer.
  else if (new TextEncoder().encode(f.password).length > 72) errors.password = t('v.passwordMax');
  if (f.confirm !== f.password) errors.confirm = t('v.confirm');
  return errors;
}

const CONFLICT = {
  email_taken: { email: 'v.emailTaken' },
  username_taken: { username: 'v.usernameTaken' },
};

export default function Register() {
  const { t, tcText } = useI18n();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setFormError(null);
    const found = validate(form, t);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    const payload = { username: form.username.trim(), email: form.email.trim(), password: form.password };
    try {
      await api.register(payload);
    } catch (err) {
      setSubmitting(false);
      if (err.status === 409) return setErrors(Object.fromEntries(Object.entries(CONFLICT[err.body?.reason] ?? {}).map(([k, v]) => [k, t(v)])));
      if (err.status === 400 && err.body?.details) {
        return setErrors(Object.fromEntries(err.body.details.map((d) => [d.path, tcText(d.message)])));
      }
      return setFormError(t('login.err.server'));
    }
    // Registering returns only user_id (as in the sequence diagram); signing in is a separate step.
    try {
      await api.login(payload.email, payload.password);
      navigate('/overview', { replace: true });
    } catch {
      navigate('/login', { replace: true, state: { email: payload.email } });
    }
  }

  // The error sits outside <label> so it is announced as a description, not read as part of the field name.
  const field = (key, label, props) => (
    <div className="field">
      <label className="label" htmlFor={`register-${key}`}>{label}</label>
      <input id={`register-${key}`} className="input" value={form[key]} onChange={update(key)}
             aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `${key}-error` : undefined} {...props} />
      {errors[key] && <span id={`${key}-error`} className="field__error">{errors[key]}</span>}
    </div>
  );

  return (
    <>
      <GuestHeader />
      <main>
        <div className="page">
          <section className="section auth-page">
            <div className="label label--ink">{t('reg.label')}</div>
            <h2 style={{ marginTop: 8 }}>{t('reg.title')}</h2>
            <p style={{ marginTop: 8, fontSize: 'var(--text-sm)' }}>
              {t('reg.sub')}
            </p>

            <form className="stack" onSubmit={onSubmit} noValidate>
              {field('username', t('reg.username'), { autoComplete: 'username', placeholder: t('reg.usernamePh') })}
              {field('email', t('auth.email'), { type: 'email', autoComplete: 'email', placeholder: 'nama@binus.ac.id' })}
              {field('password', t('auth.password'), { type: 'password', autoComplete: 'new-password', placeholder: t('auth.passwordMin') })}
              {field('confirm', t('reg.confirm'), { type: 'password', autoComplete: 'new-password' })}

              {formError && <div className="callout" role="alert">{formError}</div>}

              <button className="btn" type="submit" disabled={submitting}>
                {submitting ? t('reg.creating') : t('reg.submit')}
              </button>
            </form>

            <p style={{ marginTop: 'var(--space-5)', fontSize: 'var(--text-sm)' }}>
              {t('reg.haveAccount')} <Link to="/login">{t('reg.login')}</Link>
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
