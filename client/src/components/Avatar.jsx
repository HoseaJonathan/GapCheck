import { useEffect, useState } from 'react';
import { useProfilePhoto } from '../profilePhoto.js';

/** The user's chosen profile picture when there is one (and it loads), their initials otherwise. */
export default function Avatar({ user, className = '' }) {
  const photo = useProfilePhoto(user?._id);
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [photo]);

  return (
    <span className={`avatar ${className}`.trim()} aria-hidden="true">
      {photo && !broken
        ? <img src={photo} alt="" className="avatar__img" onError={() => setBroken(true)} />
        : (user?.profile?.initials ?? '··')}
    </span>
  );
}
