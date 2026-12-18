import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useI18n } from '../i18n/index.jsx';
import Avatar from './Avatar.jsx';

export const LEVEL_LABEL = { new: 'New', beginner: 'Beginner', intermediate: 'Intermediate' };

/**
 * The avatar in the top bar. Hovering previews a small card with the account's basics;
 * clicking the avatar pins it open until the avatar is clicked again, the user clicks
 * outside, presses Escape, or navigates.
 */
/**
 * `level` is the account's real level. `simulated` is set only while the admin
 * previews another level, so the card names both instead of contradicting the
 * simulator chip.
 */
export default function ProfileMenu({ user, level, simulated }) {
  const { t } = useI18n();
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const rootRef = useRef(null);
  const closeTimer = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const open = hover || pinned;

  // Any navigation (including "Pengaturan profil") closes the card.
  useEffect(() => { setPinned(false); setHover(false); }, [pathname]);

  useEffect(() => {
    if (!pinned) return undefined;
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setPinned(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setPinned(false); setHover(false); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [pinned]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  // A short delay lets the pointer cross the gap between the avatar and the card.
  const enter = () => { clearTimeout(closeTimer.current); setHover(true); };
  const leave = () => { closeTimer.current = setTimeout(() => setHover(false), 150); };

  async function logout() {
    await api.logout().catch(() => {});
    navigate('/login', { replace: true });
  }

  return (
    <div className="profile-menu" ref={rootRef} onMouseEnter={enter} onMouseLeave={leave}>
      <button type="button" className={`avatar-button${pinned ? ' is-pinned' : ''}`}
        aria-haspopup="true" aria-expanded={open} aria-controls="profile-card"
        aria-label={t('profile.menu')} title={user?.email} onClick={() => setPinned((p) => !p)}>
        <Avatar user={user} />
      </button>

      {open && (
        <div id="profile-card" className="profile-card" role="dialog" aria-label={t('profile.info')}>
          <div className="profile-card__name">{user?.profile?.display_name ?? user?.username}</div>
          <dl className="profile-card__info">
            <div><dt>{t('profile.level')}</dt><dd>{simulated
              ? t('profile.simulated', { sim: LEVEL_LABEL[simulated] ?? simulated, real: LEVEL_LABEL[level] ?? level ?? '—' })
              : LEVEL_LABEL[level] ?? level ?? '—'}</dd></div>
            <div><dt>Email</dt><dd className="profile-card__email">{user?.email}</dd></div>
          </dl>
          <Link to="/settings" className="profile-card__settings">{t('profile.settings')}</Link>
          <hr className="profile-card__rule" />
          <div className="profile-card__foot">
            <button type="button" className="btn--link label profile-card__logout" onClick={logout}>{t('profile.logout')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
