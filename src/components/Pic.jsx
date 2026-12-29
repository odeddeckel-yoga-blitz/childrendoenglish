import { pic } from '../../scripts/hub/art.mjs';

/** One of the drawings of the home page (scripts/hub/art.mjs). Decoration: the text next to it says the same. */
export default function Pic({ of, className = 'p' }) {
  return <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: pic(of) }} />;
}
