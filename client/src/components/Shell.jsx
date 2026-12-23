import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { PUZZLE_ANSWERED, useApi, api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useI18n } from '../i18n/index.jsx';
import LanguageSwitch from './LanguageSwitch.jsx';
import ProfileMenu from './ProfileMenu.jsx';

const NAV = [
  { to: '/overview', label: 'nav.overview' },
  { to: '/modules', label: 'nav.modules' },
  { to: '/puzzle', label: 'nav.puzzle' },
  { to: '/assessment', label: 'nav.assessment' },
];

const LEVEL_OPTIONS = [['new', 'NEW 0–40'], ['beginner', 'BEGINNER 41–70'], ['intermediate', 'INTERMEDIATE 71–100']];

/**
 * Dev/demo only: the level simulator. Previews the app as a learner of the picked
 * level; "ASLI" ends it. The server keeps the admin's real level untouched, so this
 * is a view setting, not a result. A full reload refetches every screen.
 */
function AdminLevel({ simulated, actual }) {
  const { t } = useI18n();
  const change = async (e) => {
    await api.setAdminLevel(e.target.value || null);
    window.location.assign('/overview');
  };
  return (
    <label className={`chip chip--admin${simulated ? ' chip--sim' : ''}`} title={t('admin.title')}
      style={{ display: 'inline-flex', gap: 4, alignItems: 'center', whiteSpace: 'nowrap' }}>
      <span className="chip__word">{simulated ? t('admin.simulation') : t('admin.word')}</span>
      <select value={simulated ?? ''} onChange={change} className="mono" aria-label={t('admin.title')}
        style={{ font: 'inherit', border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
        <option value="">{t('admin.real')}{actual ? ` (${actual.toUpperCase()})` : ''}</option>
        {LEVEL_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
  );
}

export default function Shell() {
  // Shell stays mounted across pages, so it re-reads the streak when a puzzle answer changes it.
  const [streakVersion, setStreakVersion] = useState(0);
  useEffect(() => {
    const bump = () => setStreakVersion((v) => v + 1);
    window.addEventListener(PUZZLE_ANSWERED, bump);
    return () => window.removeEventListener(PUZZLE_ANSWERED, bump);
  }, []);
  const { data } = useApi(() => api.overview(), [streakVersion]);
  const streak = data?.puzzle?.streak_days ?? 0;
  const { user } = useAuth();
  const { t } = useI18n();

  return (
    <>
      <header className="topbar">
        <div className="topbar__inner">
          <Link to="/overview" className="wordmark" aria-label={t('nav.homeAria')} style={{ color: 'inherit', textDecoration: 'none' }}>
            <span className="wordmark__mark" />gapcheck
          </Link>
          <nav className="nav">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}
                className={({ isActive }) => (isActive ? 'is-active' : '')}>
                {t(item.label)}
              </NavLink>
            ))}
          </nav>
          <div className="search"><span>{t('nav.search')}</span><kbd>⌘K</kbd></div>
          <LanguageSwitch />
          {user?.is_admin
            ? <AdminLevel simulated={user.simulated_level} actual={data?.actual_level ?? user.level} />
            : <span className="chip">{t('nav.streak', { n: streak })}</span>}
          <ProfileMenu user={user} level={data?.actual_level ?? user?.level} simulated={user?.simulated_level} />
        </div>
      </header>
      <main><Outlet /></main>
    </>
  );
}
