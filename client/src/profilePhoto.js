import { useEffect, useState } from 'react';

/*
 * The profile picture lives only in this browser (localStorage), per user, as a small
 * JPEG data URL. It is never uploaded: another device or browser shows the initials.
 */
const keyOf = (userId) => `gc_photo_${userId}`;
const EVENT = 'gc-photo-change';
const SIZE = 256;

export function readPhoto(userId) {
  if (!userId) return null;
  try { return localStorage.getItem(keyOf(userId)); } catch { return null; }
}

/** Throws when storage is blocked or full, so the caller can say the photo was not saved. */
export function savePhoto(userId, dataUrl) {
  localStorage.setItem(keyOf(userId), dataUrl);
  window.dispatchEvent(new Event(EVENT));
}

export function removePhoto(userId) {
  try { localStorage.removeItem(keyOf(userId)); } catch { /* storage blocked: nothing stored */ }
  window.dispatchEvent(new Event(EVENT));
}

/** The user's photo, kept in sync across components in this tab and across other tabs. */
export function useProfilePhoto(userId) {
  const [photo, setPhoto] = useState(() => readPhoto(userId));
  useEffect(() => {
    const sync = () => setPhoto(readPhoto(userId));
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync); };
  }, [userId]);
  return photo;
}

/**
 * Center-crops any drawable (image bitmap, video frame) to a square and shrinks it,
 * so a phone photo of several MB becomes a ~20 KB JPEG that fits in localStorage.
 */
export function squareJpeg(drawable, width, height, { mirror = false } = {}) {
  const side = Math.min(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (mirror) { ctx.translate(SIZE, 0); ctx.scale(-1, 1); }
  ctx.drawImage(drawable, (width - side) / 2, (height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export async function fileToPhoto(file) {
  if (!file.type.startsWith('image/')) throw new Error('not_image');
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    return squareJpeg(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}
