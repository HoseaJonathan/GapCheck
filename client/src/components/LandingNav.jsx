import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/index.jsx';
import LanguageSwitch from './LanguageSwitch.jsx';

/**
 * Top bar for the public landing page only. Login and register keep GuestHeader,
 * so the landing page's sign-in buttons never show up on the forms they point to.
 */
export default function LandingNav() {
  const { t } = useI18n();
  return (
    <header className="lp-nav">
      <div className="lp-nav__inner">
        <Link to="/" className="wordmark lp-nav__brand" aria-label={t('nav.landingAria')}>
          <span className="wordmark__mark" />gapcheck
        </Link>
        <nav className="lp-nav__actions" aria-label={t('nav.accountAria')}>
          <LanguageSwitch />
          <Link className="btn btn--ghost" to="/login">{t('nav.login')}</Link>
          <Link className="btn" to="/register">{t('nav.register')}</Link>
        </nav>
      </div>
    </header>
  );
}
