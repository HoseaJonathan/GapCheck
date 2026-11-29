import { Link, NavLink, Outlet } from 'react-router-dom';
import { useApi, api } from '../api.js';
import { useAuth } from '../auth.jsx';
import ProfileMenu from './ProfileMenu.jsx';

const NAV = [
  { to: '/overview', label: 'Overview' },
  { to: '/modules', label: 'Modules' },
  { to: '/progress', label: 'Progress' },
  { to: '/puzzle', label: 'Puzzle' },
  { to: '/assessment', label: 'Assessment' },
];

/** Dev/demo only: the admin picks which level's path the whole app shows. A full reload refetches every screen. */
function AdminLevel({ level }) {
  const change = async (e) => {
    await api.setAdminLevel(e.target.value);
    window.location.assign('/overview');
  };
  return (
    <label className="chip" title="Admin: pilih jalur belajar" style={{ display: 'inline-flex', gap: 4, alignItems: 'center', whiteSpace: 'nowrap' }}>
      ADMIN
      <select value={level ?? ''} onChange={change} className="mono" aria-label="Jalur belajar admin"
        style={{ font: 'inherit', border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
        <option value="new">NEW</option>
        <option value="beginner">BEGINNER</option>
        <option value="intermediate">INTERMEDIATE</option>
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
          {user?.is_admin ? <AdminLevel level={data?.level ?? user.level} /> : <span className="chip">{streak}-DAY STREAK</span>}
          <ProfileMenu user={user} level={data?.level ?? user?.level} />
        </div>
      </header>
      <main><Outlet /></main>
    </>
  );
}
