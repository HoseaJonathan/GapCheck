import { Link, NavLink, Outlet } from 'react-router-dom';
import { useApi, api } from '../api.js';
import { useAuth } from '../auth.jsx';
import ProfileMenu from './ProfileMenu.jsx';

const NAV = [
  { to: '/overview', label: 'Overview' },
  { to: '/modules', label: 'Modules' },
  { to: '/puzzle', label: 'Puzzle' },
  { to: '/assessment', label: 'Assessment' },
];

const LEVEL_OPTIONS = [['new', 'NEW 0–40'], ['beginner', 'BEGINNER 41–70'], ['intermediate', 'INTERMEDIATE 71–100']];

/**
 * Dev/demo only: the level simulator. Previews the app as a learner of the picked
 * level; "ASLI" ends it. The server keeps the admin's real level untouched, so this
 * is a view setting, not a result. A full reload refetches every screen.
 */
function AdminLevel({ simulated, actual }) {
  const change = async (e) => {
    await api.setAdminLevel(e.target.value || null);
    window.location.assign('/overview');
  };
  return (
    <label className={`chip chip--admin${simulated ? ' chip--sim' : ''}`} title="Admin: simulasi level dashboard"
      style={{ display: 'inline-flex', gap: 4, alignItems: 'center', whiteSpace: 'nowrap' }}>
      <span className="chip__word">{simulated ? 'SIMULASI' : 'ADMIN'}</span>
      <select value={simulated ?? ''} onChange={change} className="mono" aria-label="Simulasi level dashboard"
        style={{ font: 'inherit', border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
        <option value="">ASLI{actual ? ` (${actual.toUpperCase()})` : ''}</option>
        {LEVEL_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
  );
}

export default function Shell() {
  const { data } = useApi(() => api.overview(), []);
  const streak = data?.puzzle?.streak_days ?? 0;
  const { user } = useAuth();

  return (
    <>
      <header className="topbar">
        <div className="topbar__inner">
          <Link to="/overview" className="wordmark" aria-label="Gapcheck, ke Overview" style={{ color: 'inherit', textDecoration: 'none' }}>
            <span className="wordmark__mark" />gapcheck
          </Link>
          <nav className="nav">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}
                className={({ isActive }) => (isActive ? 'is-active' : '')}>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="search"><span>Search</span><kbd>⌘K</kbd></div>
          {user?.is_admin
            ? <AdminLevel simulated={user.simulated_level} actual={data?.actual_level ?? user.level} />
            : <span className="chip">{streak}-DAY STREAK</span>}
          <ProfileMenu user={user} level={data?.actual_level ?? user?.level} simulated={user?.simulated_level} />
        </div>
      </header>
      <main><Outlet /></main>
    </>
  );
}
