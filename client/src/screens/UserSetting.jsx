import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import Avatar from '../components/Avatar.jsx';
import AvatarPickerDialog from '../components/AvatarPickerDialog.jsx';
import CameraDialog from '../components/CameraDialog.jsx';
import PasswordDialog from '../components/PasswordDialog.jsx';
import { LEVEL_LABEL } from '../components/ProfileMenu.jsx';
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
  { id: 'akun', label: 'Akun', sections: [
    { id: 'profil', label: 'Profil' },
    { id: 'keamanan', label: 'Keamanan' },
  ] },
  { id: 'belajar', label: 'Belajar', sections: [
    { id: 'level', label: 'Level & jalur' },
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
  const photo = useProfilePhoto(user?._id);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [message, setMessage] = useState('');

  function store(src) {
    try {
      savePhoto(user._id, src);
      setMessage('Foto profil disimpan di browser ini.');
    } catch {
      setMessage('Foto tidak bisa disimpan: penyimpanan browser diblokir atau penuh.');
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
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPickerOpen(true)}>Pilih foto profil</button>
        {/* Camera: hidden for now, remove `hidden` to bring it back. */}
        <button type="button" className="btn btn--ghost btn--sm" hidden onClick={() => setCameraOpen(true)}>Ambil dari kamera</button>
        {photo && (
          <button type="button" className="btn--link photo-picker__remove"
            onClick={() => { removePhoto(user._id); setMessage('Foto profil dihapus.'); }}>
            Hapus foto
          </button>
        )}
      </div>
      <span className="settings-field__hint" role="status">
        {message || 'Pilihan foto hanya disimpan di browser ini.'}
      </span>
      <AvatarPickerDialog open={pickerOpen} onClose={() => setPickerOpen(false)} current={photo}
        onPick={(src) => { store(src); setPickerOpen(false); }} />
      <CameraDialog open={cameraOpen} onClose={() => setCameraOpen(false)}
        onCapture={(dataUrl) => { store(dataUrl); setCameraOpen(false); }} />
    </div>
  );
}

function SecuritySection({ user }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="settings-row">
        <div>
          <div className="settings-field__label">Password</div>
          <div className="settings-field__hint">Ganti password akun. Login di perangkat lain akan dikeluarkan.</div>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen(true)}>Ganti password</button>
      </div>
      <Field label="Peran" value={user?.is_admin ? 'Admin' : 'Pengguna'} />
      <PasswordDialog open={open} onClose={() => setOpen(false)} email={user?.email} />
    </>
  );
}

function SectionBody({ id, user }) {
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
        <Field label="Nama tampilan" value={user?.profile?.display_name} />
        <Field label="Username" value={user?.username} />
        <Field label="Email" value={user?.email} />
        <Field label="Inisial" value={user?.profile?.initials} hint="Ditampilkan di avatar saat belum ada foto profil." />
      </>
    );
  }
  if (id === 'keamanan') return <SecuritySection user={user} />;
  return (
    <>
      <Field label="Level saat ini" value={LEVEL_LABEL[user?.level] ?? user?.level} />
      <Field label="Status diagnostik" value={user?.diagnostic_status ? 'Selesai' : 'Belum dikerjakan'} />
      <Field label="Streak" value={`${user?.statistics?.streak_days ?? 0} hari`} />
      <Field label="Bonus poin" value={user?.statistics?.bonus_points ?? 0} />
    </>
  );
}

export default function UserSetting() {
  const { user } = useAuth();
  const [categoryId, setCategoryId] = useState('akun');
  const [sectionId, setSectionId] = useState('profil');
  const category = CATEGORIES.find((c) => c.id === categoryId);
  const section = category.sections.find((s) => s.id === sectionId) ?? category.sections[0];

  const pickCategory = (c) => { setCategoryId(c.id); setSectionId(c.sections[0].id); };

  return (
    <div className="page settings-page">
      <h1>Pengaturan</h1>
      <div className="settings">
        <nav className="settings__cats" aria-label="Kategori pengaturan">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" onClick={() => pickCategory(c)}
              className={`settings__item${c.id === categoryId ? ' is-active' : ''}`}
              aria-current={c.id === categoryId ? 'true' : undefined}>
              {c.label}
            </button>
          ))}
        </nav>
        <nav className="settings__sections" aria-label={`Bagian ${category.label}`}>
          <div className="settings__heading">{category.label}</div>
          {category.sections.map((s) => (
            <button key={s.id} type="button" onClick={() => setSectionId(s.id)}
              className={`settings__item${s.id === section.id ? ' is-active' : ''}`}
              aria-current={s.id === section.id ? 'true' : undefined}>
              {s.label}
            </button>
          ))}
        </nav>
        <section className="settings__content">
          <h2 className="settings__title">{section.label}</h2>
          <SectionBody id={section.id} user={user} />
        </section>
      </div>
    </div>
  );
}
