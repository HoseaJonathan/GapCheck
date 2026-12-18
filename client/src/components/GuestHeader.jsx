import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/index.jsx';
import LanguageSwitch from './LanguageSwitch.jsx';

/** Top bar for the login and register screens. The landing page has its own (LandingNav). */
export default function GuestHeader() {
  const { t } = useI18n();
  return (
    <header className="topbar">
      <div className="topbar__inner">
        <Link to="/" className="wordmark" style={{ color: 'inherit', textDecoration: 'none' }}>
          <span className="wordmark__mark" />gapcheck
        </Link>
        <span className="label" style={{ marginLeft: 'auto' }}>{t('guest.tag')}</span>
        <LanguageSwitch />
      </div>
    </header>
  );
}
