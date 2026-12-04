import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';

/** Built-in profile pictures, served from client/public/avatars. */
export const PRESET_AVATARS = [
  { id: 'cat', label: 'Kucing', alt: 'Picture of a cat' },
  { id: 'dog', label: 'Anjing', alt: 'Picture of a dog' },
  { id: 'fox', label: 'Rubah', alt: 'Picture of a fox' },
  { id: 'bear', label: 'Beruang', alt: 'Picture of a bear' },
  { id: 'panda', label: 'Panda', alt: 'Picture of a panda' },
  { id: 'rabbit', label: 'Kelinci', alt: 'Picture of a rabbit' },
  { id: 'owl', label: 'Burung hantu', alt: 'Picture of an owl' },
  { id: 'frog', label: 'Katak', alt: 'Picture of a frog' },
  { id: 'koala', label: 'Koala', alt: 'Picture of a koala' },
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
  const [selected, setSelected] = useState(current);
  useEffect(() => { if (open) setSelected(current); }, [open, current]);

  return (
    <Modal open={open} onClose={onClose} title="Pilih foto profil" className="modal--flex">
      <div className="preset-grid" role="radiogroup" aria-label="Foto profil">
        {PRESET_AVATARS.map((a) => (
          <button key={a.id} type="button" role="radio" aria-checked={selected === a.src}
            className={`preset${selected === a.src ? ' is-selected' : ''}`}
            onClick={() => setSelected(a.src)} onDoubleClick={() => onPick(a.src)}>
            <PresetImage src={a.src} alt={a.alt} />
            <span className="preset__label">{a.label}</span>
          </button>
        ))}
      </div>
      <div className="modal__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose}>Batal</button>
        <button type="button" className="btn" disabled={!selected} onClick={() => onPick(selected)}>Gunakan</button>
      </div>
    </Modal>
  );
}
