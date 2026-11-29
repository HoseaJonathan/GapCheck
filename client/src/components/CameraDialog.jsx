import { useEffect, useRef, useState } from 'react';
import Modal from './Modal.jsx';
import { squareJpeg } from '../profilePhoto.js';

const CAMERA_ERROR = {
  NotAllowedError: 'Akses kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser.',
  NotFoundError: 'Tidak ada kamera yang terdeteksi.',
  NotReadableError: 'Kamera sedang dipakai aplikasi lain.',
};

/** Asks for the camera, shows a mirrored preview, and hands back one square JPEG. */
export default function CameraDialog({ open, onClose, onCapture }) {
  const videoRef = useRef(null);
  const [error, setError] = useState('');
  const [shot, setShot] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    let stream;
    let cancelled = false;
    setError(''); setShot(null); setReady(false);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Browser ini tidak mendukung kamera.');
      return undefined;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: false })
      .then((s) => {
        if (cancelled) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch((err) => { if (!cancelled) setError(CAMERA_ERROR[err.name] ?? 'Kamera tidak bisa dibuka.'); });

    // The camera light goes off as soon as the window closes.
    return () => { cancelled = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, [open]);

  function capture() {
    const v = videoRef.current;
    if (!v?.videoWidth) return;
    setShot(squareJpeg(v, v.videoWidth, v.videoHeight, { mirror: true }));
  }

  return (
    <Modal open={open} onClose={onClose} title="Ambil foto">
      {error ? (
        <p className="form-error">{error}</p>
      ) : (
        <div className="camera">
          <video ref={videoRef} className="camera__video" autoPlay playsInline muted
            onLoadedData={() => setReady(true)} hidden={!!shot} />
          {shot && <img src={shot} alt="Hasil foto" className="camera__video" />}
        </div>
      )}
      <div className="modal__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose}>Batal</button>
        {!error && (shot ? (
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setShot(null)}>Ulangi</button>
            <button type="button" className="btn" onClick={() => onCapture(shot)}>Gunakan foto</button>
          </>
        ) : (
          <button type="button" className="btn" onClick={capture} disabled={!ready}>Ambil</button>
        ))}
      </div>
    </Modal>
  );
}
