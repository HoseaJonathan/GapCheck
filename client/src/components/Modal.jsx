import { useEffect, useRef } from 'react';
import { useI18n } from '../i18n/index.jsx';

/**
 * A floating window in the middle of the screen. Built on <dialog>.showModal(), which
 * centers it, dims the page behind, keeps focus inside, and closes on Escape.
 */
export default function Modal({ open, onClose, title, className = '', children }) {
  const ref = useRef(null);
  const { t } = useI18n();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className={`modal ${className}`.trim()} aria-labelledby="modal-title"
      onClose={onClose} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      {open && (
        <>
          <div className="modal__head">
            <h2 id="modal-title" className="modal__title">{title}</h2>
            <button type="button" className="modal__close" aria-label={t('common.close')} onClick={onClose}>×</button>
          </div>
          {children}
        </>
      )}
    </dialog>
  );
}
