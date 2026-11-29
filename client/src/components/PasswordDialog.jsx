import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { api } from '../api.js';

const MIN = 8;

function errorText(err) {
  const reason = err?.body?.reason;
  if (err?.status === 429) {
    const s = err.body?.retry_after_seconds;
    return `Terlalu banyak percobaan. Coba lagi${s ? ` dalam ${Math.ceil(s / 60)} menit` : ' nanti'}.`;
  }
  if (reason === 'wrong_password') return 'Password lama salah.';
  if (reason === 'same_password') return 'Password baru harus berbeda dari password lama.';
  if (err?.body?.details?.length) return err.body.details[0].message;
  return 'Terjadi kesalahan. Coba lagi.';
}

/**
 * Step 1: type the current password and confirm it.
 * Step 2: type the new password twice.
 * The server checks the current password again on save, and signs out every other login.
 */
export default function PasswordDialog({ open, onClose, email }) {
  const [step, setStep] = useState('verify');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Every opening starts clean; no password stays in memory after the window closes.
  useEffect(() => {
    if (!open) return;
    setStep('verify'); setCurrent(''); setNext(''); setRepeat(''); setError(''); setBusy(false);
  }, [open]);

  async function verify(e) {
    e.preventDefault();
    if (!current) return setError('Masukkan password lama.');
    setBusy(true); setError('');
    try {
      await api.verifyPassword(current);
      setStep('new');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    if (next.length < MIN) return setError(`Password baru minimal ${MIN} karakter.`);
    if (next !== repeat) return setError('Konfirmasi password baru tidak sama.');
    if (next === current) return setError('Password baru harus berbeda dari password lama.');
    setBusy(true); setError('');
    try {
      await api.changePassword(current, next);
      setCurrent(''); setNext(''); setRepeat('');
      setStep('done');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Ganti password">
      {step === 'verify' && (
        <form onSubmit={verify} className="modal__form">
          {/* Lets password managers tie the change to this account. */}
          <input type="email" autoComplete="username" value={email ?? ''} readOnly hidden />
          <p className="modal__lead">Untuk keamanan, masukkan password lamamu dulu.</p>
          <label className="settings-field">
            <span className="settings-field__label">Password lama</span>
            <input className="settings-field__input settings-field__input--edit" type="password"
              autoComplete="current-password" autoFocus value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>Batal</button>
            <button type="submit" className="btn" disabled={busy}>{busy ? 'Memeriksa…' : 'Konfirmasi'}</button>
          </div>
        </form>
      )}

      {step === 'new' && (
        <form onSubmit={save} className="modal__form">
          <input type="email" autoComplete="username" value={email ?? ''} readOnly hidden />
          <p className="modal__lead">Password lama benar. Sekarang buat password baru, minimal {MIN} karakter.</p>
          <label className="settings-field">
            <span className="settings-field__label">Password baru</span>
            <input className="settings-field__input settings-field__input--edit" type="password"
              autoComplete="new-password" autoFocus value={next} onChange={(e) => setNext(e.target.value)} />
          </label>
          <label className="settings-field">
            <span className="settings-field__label">Konfirmasi password baru</span>
            <input className="settings-field__input settings-field__input--edit" type="password"
              autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>Batal</button>
            <button type="submit" className="btn" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan password'}</button>
          </div>
        </form>
      )}

      {step === 'done' && (
        <>
          <p className="modal__lead">Password berhasil diganti. Login di perangkat lain sudah dikeluarkan.</p>
          <div className="modal__actions">
            <button type="button" className="btn" onClick={onClose} autoFocus>Tutup</button>
          </div>
        </>
      )}
    </Modal>
  );
}
