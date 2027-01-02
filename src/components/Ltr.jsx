// Runs of English words and numbers with what belongs to them ("560+", "6-12", "Band I"), as heb() of scripts/hub/shell.mjs wraps
// them; a full stop at the end of the run stays outside: it ends the Hebrew sentence.
const RUN = /([A-Za-z0-9](?:[A-Za-z0-9'!+.-]*[A-Za-z0-9+])?(?: [A-Za-z0-9](?:[A-Za-z0-9'!+.-]*[A-Za-z0-9+])?)*)/;

/** A line of the interface. In Hebrew every English or number run gets its own direction, so the line keeps its order. */
export default function Ltr({ text, lang }) {
  if (lang !== 'he') return text;
  return text.split(RUN).map((s, i) => (i % 2 ? <bdi key={i} dir="ltr" className={s.includes(' ') ? undefined : 'one'}>{s}</bdi> : s));
}
