import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { api } from '../api.js';
import { useI18n } from '../i18n/index.jsx';

const MIN = 8;

function errorText(err, t, tcText) {
  const reason = err?.body?.reason;
  if (err?.status === 429) {
    const s = err.body?.retry_after_seconds;
    return s ? t('pw.err.tooMany', { n: Math.ceil(s / 60) }) : t('pw.err.tooManyLater');
  }
  if (reason === 'wrong_password') return t('pw.err.wrong');
  if (reason === 'same_password') return t('pw.err.same');
  if (err?.body?.details?.length) return tcText(err.body.details[0].message);
  return t('pw.err.generic');
}

/**
 * Step 1: type the current password and confirm it.
 * Step 2: type the new password twice.
 * The server checks the current password again on save, and signs out every other login.
 */
export default function PasswordDialog({ open, onClose, email }) {
  const { t, tcText } = useI18n();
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
    if (!current) return setError(t('pw.err.enterCurrent'));
    setBusy(true); setError('');
    try {
      await api.verifyPassword(current);
      setStep('new');
    } catch (err) {
      setError(errorText(err, t, tcText));
    } finally {
      setBusy(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    if (next.length < MIN) return setError(t('pw.err.min', { n: MIN }));
    if (next !== repeat) return setError(t('pw.err.mismatch'));
    if (next === current) return setError(t('pw.err.same'));
    setBusy(true); setError('');
    try {
      await api.changePassword(current, next);
      setCurrent(''); setNext(''); setRepeat('');
      setStep('done');
    } catch (err) {
      setError(errorText(err, t, tcText));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={t('pw.title')}>
      {step === 'verify' && (
        <form onSubmit={verify} className="modal__form">
          {/* Lets password managers tie the change to this account. */}
          <input type="email" autoComplete="username" value={email ?? ''} readOnly hidden />
          <p className="modal__lead">{t('pw.lead')}</p>
          <label className="settings-field">
            <span className="settings-field__label">{t('pw.current')}</span>
            <input className="settings-field__input settings-field__input--edit" type="password"
              autoComplete="current-password" autoFocus value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>{t('common.cancel')}</button>
            <button type="submit" className="btn" disabled={busy}>{busy ? t('pw.checking') : t('pw.confirm')}</button>
          </div>
        </form>
      )}

      {step === 'new' && (
        <form onSubmit={save} className="modal__form">
          <input type="email" autoComplete="username" value={email ?? ''} readOnly hidden />
          <p className="modal__lead">{t('pw.newLead', { n: MIN })}</p>
          <label className="settings-field">
            <span className="settings-field__label">{t('pw.new')}</span>
            <input className="settings-field__input settings-field__input--edit" type="password"
              autoComplete="new-password" autoFocus value={next} onChange={(e) => setNext(e.target.value)} />
          </label>
          <label className="settings-field">
            <span className="settings-field__label">{t('pw.repeat')}</span>
            <input className="settings-field__input settings-field__input--edit" type="password"
              autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>{t('common.cancel')}</button>
            <button type="submit" className="btn" disabled={busy}>{busy ? t('pw.saving') : t('pw.save')}</button>
          </div>
        </form>
      )}

      {step === 'done' && (
        <>
          <p className="modal__lead">{t('pw.done')}</p>
          <div className="modal__actions">
            <button type="button" className="btn" onClick={onClose} autoFocus>{t('common.close')}</button>
          </div>
        </>
      )}
    </Modal>
  );
}
