// CDE /he/ → KidsDoMath's Hebrew grade pages: one line under "by age" (owner 12-22, A2663). Plain links: no rel, no UTM
// (KDM reads the referrer). Both addresses answered 200 with lang="he" on 12-22 (checked); /he/grade-<n> on KDM redirects, so
// link these. The Hebrew grade pages here do not carry the line.
export const KDM_HE_GRADES = [
  { href: 'https://kidsdomath.com/he/math-games-for-grade-1', label: 'לכיתה א׳' },
  { href: 'https://kidsdomath.com/he/math-games-for-grade-3', label: 'לכיתה ג׳' },
];
export function kdmHeLine() {
  const links = KDM_HE_GRADES.map((g) => `<a href="${g.href}" style="display:inline-block;padding:.6rem .4rem;text-decoration:underline">${g.label}</a>`).join(' &middot; ');
  return `\n      <p style="text-align:center;margin-top:.8rem">לומדים גם חשבון? באתר השני שלנו, <bdi dir="ltr">KidsDoMath</bdi>, יש משחקי חשבון בעברית: ${links}</p>`;
}
