import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import Avatar from '../components/Avatar.jsx';
import AvatarPickerDialog from '../components/AvatarPickerDialog.jsx';
import CameraDialog from '../components/CameraDialog.jsx';
import PasswordDialog from '../components/PasswordDialog.jsx';
import { LEVEL_LABEL } from '../components/ProfileMenu.jsx';
import { useI18n } from '../i18n/index.jsx';
import { removePhoto, savePhoto, useProfilePhoto } from '../profilePhoto.js';
// Kept for later: choosing a photo from the user's own files.
// import { useRef } from 'react';
// import { fileToPhoto } from '../profilePhoto.js';

/*
 * Settings laid out like Outlook's: categories on the left, the sections of the chosen
 * category in the middle, and the chosen section's fields on the right.
 * Profile fields are read-only: the API has no endpoint to update a profile yet.
 */
const CATEGORIES = [
  { id: 'akun', label: 'set.cat.account', sections: [
    { id: 'profil', label: 'set.sec.profile' },
    { id: 'keamanan', label: 'set.sec.security' },
  ] },
  { id: 'belajar', label: 'set.cat.learning', sections: [
    { id: 'level', label: 'set.sec.level' },
  ] },
];

function Field({ label, value, hint }) {
  return (
    <label className="settings-field">
      <span className="settings-field__label">{label}</span>
      <input className="settings-field__input" value={value ?? ''} readOnly />
      {hint && <span className="settings-field__hint">{hint}</span>}
    </label>
  );
}

/**
 * Picks a profile picture from the built-in set; the choice is stored only in this browser.
 * Choosing from files and from the camera are kept below for later but switched off.
 */
function PhotoPicker({ user }) {
  const { t } = useI18n();
  const photo = useProfilePhoto(user?._id);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [message, setMessage] = useState('');

  function store(src) {
    try {
      savePhoto(user._id, src);
      setMessage(t('set.photoSaved'));
    } catch {
      setMessage(t('set.photoFailed'));
    }
  }

  /* Kept for later: choosing a photo from the user's own files.
  const fileRef = useRef(null);
  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // picking the same file again still fires change
    if (!file) return;
    try {
      store(await fileToPhoto(file));
    } catch {
      setMessage('File itu bukan gambar yang bisa dibaca.');
    }
  }
  */

  return (
    <div className="photo-picker">
      <div className="photo-picker__actions">
        {/* Kept for later: choosing a photo from the user's own files.
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => fileRef.current?.click()}>Pilih dari file</button>
        */}
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPickerOpen(true)}>{t('set.pickPhoto')}</button>
        {/* Camera: hidden for now, remove `hidden` to bring it back. */}
        <button type="button" className="btn btn--ghost btn--sm" hidden onClick={() => setCameraOpen(true)}>{t('set.camera')}</button>
        {photo && (
          <button type="button" className="btn--link photo-picker__remove"
            onClick={() => { removePhoto(user._id); setMessage(t('set.photoRemoved')); }}>
            {t('set.removePhoto')}
          </button>
        )}
      </div>
      <span className="settings-field__hint" role="status">
        {message || t('set.photoNote')}
      </span>
      <AvatarPickerDialog open={pickerOpen} onClose={() => setPickerOpen(false)} current={photo}
        onPick={(src) => { store(src); setPickerOpen(false); }} />
      <CameraDialog open={cameraOpen} onClose={() => setCameraOpen(false)}
        onCapture={(dataUrl) => { store(dataUrl); setCameraOpen(false); }} />
    </div>
  );
}

function SecuritySection({ user }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="settings-row">
        <div>
          <div className="settings-field__label">{t('set.password')}</div>
          <div className="settings-field__hint">{t('set.passwordHint')}</div>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen(true)}>{t('set.changePassword')}</button>
      </div>
      <Field label={t('set.role')} value={user?.is_admin ? t('set.role.admin') : t('set.role.user')} />
      <PasswordDialog open={open} onClose={() => setOpen(false)} email={user?.email} />
    </>
  );
}

function SectionBody({ id, user }) {
  const { t } = useI18n();
  if (id === 'profil') {
    return (
      <>
        <div className="settings-profile">
          <Avatar user={user} className="avatar--lg" />
          <div>
            <div className="settings-profile__name">{user?.profile?.display_name ?? user?.username}</div>
            <div className="settings-profile__email">{user?.email}</div>
          </div>
        </div>
        <PhotoPicker user={user} />
        <Field label={t('set.displayName')} value={user?.profile?.display_name} />
        <Field label={t('set.username')} value={user?.username} />
        <Field label={t('set.email')} value={user?.email} />
        <Field label={t('set.initials')} value={user?.profile?.initials} hint={t('set.initialsHint')} />
      </>
    );
  }
  if (id === 'keamanan') return <SecuritySection user={user} />;
  return (
    <>
      <Field label={t('set.currentLevel')} value={LEVEL_LABEL[user?.level] ?? user?.level} />
      <Field label={t('set.diagStatus')} value={user?.diagnostic_status ? t('set.diagDone') : t('set.diagNone')} />
      <Field label={t('set.streak')} value={t('set.streakDays', { n: user?.statistics?.streak_days ?? 0 })} />
      <Field label={t('set.bonus')} value={user?.statistics?.bonus_points ?? 0} />
    </>
  );
}

export default function UserSetting() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [categoryId, setCategoryId] = useState('akun');
  const [sectionId, setSectionId] = useState('profil');
  const category = CATEGORIES.find((c) => c.id === categoryId);
  const section = category.sections.find((s) => s.id === sectionId) ?? category.sections[0];

  const pickCategory = (c) => { setCategoryId(c.id); setSectionId(c.sections[0].id); };

  return (
    <div className="page settings-page">
      <h1>{t('set.title')}</h1>
      <div className="settings">
        <nav className="settings__cats" aria-label={t('set.catsAria')}>
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" onClick={() => pickCategory(c)}
              className={`settings__item${c.id === categoryId ? ' is-active' : ''}`}
              aria-current={c.id === categoryId ? 'true' : undefined}>
              {t(c.label)}
            </button>
          ))}
        </nav>
        <nav className="settings__sections" aria-label={t('set.sectionsAria', { name: t(category.label) })}>
          <div className="settings__heading">{t(category.label)}</div>
          {category.sections.map((s) => (
            <button key={s.id} type="button" onClick={() => setSectionId(s.id)}
              className={`settings__item${s.id === section.id ? ' is-active' : ''}`}
              aria-current={s.id === section.id ? 'true' : undefined}>
              {t(s.label)}
            </button>
          ))}
        </nav>
        <section className="settings__content">
          <h2 className="settings__title">{t(section.label)}</h2>
          <SectionBody id={section.id} user={user} />
        </section>
      </div>
    </div>
  );
}
