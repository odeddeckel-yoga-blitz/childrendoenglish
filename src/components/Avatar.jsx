import { avatarSrc } from '../utils/avatars';

/** A player's picture (utils/avatars.js). The name stands next to it, so the picture itself says nothing to a screen reader. */
export default function Avatar({ of, className = 'w-10 h-10' }) {
  return <img src={avatarSrc(of)} alt="" width="100" height="100" className={`${className} rounded-full shrink-0 inline-block`} />;
}
