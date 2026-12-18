import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import GuestHeader from '../components/GuestHeader.jsx';
import { useI18n } from '../i18n/index.jsx';

// Demo account seeded by `npm run seed` (server/src/seed). Only offered in dev builds.
const DEMO = { email: 'hosea@gapcheck.test', password: 'password123' };

function loginError(err, t) {
  if (err.status === 401) return t('login.err.401');
  if (err.status === 400) return t('login.err.400');
  if (err.status === 429) return t('login.err.429', { n: Math.ceil((err.body?.retry_after_seconds ?? 900) / 60) });
  return t('login.err.server');
}

export default function Login() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.login(email.trim(), password);
      navigate(location.state?.from || '/overview', { replace: true });
    } catch (err) {
      setError(loginError(err, t));
      setSubmitting(false);
    }
  }

  return (
    <>
      <GuestHeader />
      <main>
        <div className="page">
          <section className="section auth-page">
            <div className="label label--ink">{t('login.label')}</div>
            <h2 style={{ marginTop: 8 }}>{t('login.title')}</h2>
            <p style={{ marginTop: 8, fontSize: 'var(--text-sm)' }}>
              {t('login.sub')}
            </p>

            {location.state?.expired && (
              <div className="callout" role="status">
                {t('login.expired')}
              </div>
            )}

            <form className="stack" onSubmit={onSubmit} noValidate>
              <label className="field">
                <span className="label">{t('auth.email')}</span>
                <input className="input" type="email" autoComplete="email" required
                       value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@binus.ac.id" />
              </label>
              <label className="field">
                <span className="label">{t('auth.password')}</span>
                <input className="input" type="password" autoComplete="current-password" required
                       value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('auth.passwordMin')} />
              </label>

              {error && <div className="callout" role="alert">{error}</div>}

              <button className="btn" type="submit" disabled={submitting || !email.trim() || !password}>
                {submitting ? t('login.checking') : t('login.submit')}
              </button>

              {import.meta.env.DEV && (
                <button type="button" className="btn btn--ghost"
                        onClick={() => { setEmail(DEMO.email); setPassword(DEMO.password); }}>
                  {t('login.demo')} <span className="mono faint" style={{ marginLeft: 6 }}>{DEMO.email}</span>
                </button>
              )}
            </form>

            <p style={{ marginTop: 'var(--space-5)', fontSize: 'var(--text-sm)' }}>
              {t('login.noAccount')} <Link to="/register">{t('nav.register')}</Link>
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
