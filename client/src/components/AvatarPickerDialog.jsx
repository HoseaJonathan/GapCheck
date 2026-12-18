import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { useI18n } from '../i18n/index.jsx';

/** Built-in profile pictures, served from client/public/avatars. */
export const PRESET_AVATARS = [
  { id: 'cat' }, { id: 'dog' }, { id: 'fox' }, { id: 'bear' }, { id: 'panda' },
  { id: 'rabbit' }, { id: 'owl' }, { id: 'frog' }, { id: 'koala' },
].map((a) => ({ ...a, src: `/avatars/${a.id}.svg` }));

/** One picture: its alt text shows while it loads, and stays if the file cannot be loaded. */
function PresetImage({ src, alt }) {
  const [state, setState] = useState('loading');
  return (
    <span className="preset__frame">
      {state !== 'loaded' && <span className="preset__alt">{alt}</span>}
      {state !== 'error' && (
        <img src={src} alt={alt} className={`preset__img${state === 'loaded' ? ' is-loaded' : ''}`}
          onLoad={() => setState('loaded')} onError={() => setState('error')} />
      )}
    </span>
  );
}

/** A 3×3 grid of built-in pictures; the choice is applied with "Gunakan". */
export default function AvatarPickerDialog({ open, onClose, current, onPick }) {
  const { t } = useI18n();
  const [selected, setSelected] = useState(current);
  useEffect(() => { if (open) setSelected(current); }, [open, current]);

  return (
    <Modal open={open} onClose={onClose} title={t('avatar.title')} className="modal--flex">
      <div className="preset-grid" role="radiogroup" aria-label={t('avatar.group')}>
        {PRESET_AVATARS.map((a) => (
          <button key={a.id} type="button" role="radio" aria-checked={selected === a.src}
            className={`preset${selected === a.src ? ' is-selected' : ''}`}
            onClick={() => setSelected(a.src)} onDoubleClick={() => onPick(a.src)}>
            <PresetImage src={a.src} alt={t('avatar.alt', { name: t(`avatar.${a.id}`).toLowerCase() })} />
            <span className="preset__label">{t(`avatar.${a.id}`)}</span>
          </button>
        ))}
      </div>
      <div className="modal__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button type="button" className="btn" disabled={!selected} onClick={() => onPick(selected)}>{t('avatar.use')}</button>
      </div>
    </Modal>
  );
}
