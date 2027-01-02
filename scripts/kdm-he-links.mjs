// /he/ → the Hebrew grade pages of our maths site, KidsDoMath: one line at the end of the grown-ups' block of the Hebrew
// home page, below all the games. Plain links: no rel, no UTM (the other site reads the referrer).
// Both addresses answered 200 with <html lang="he"> and a Hebrew title on 2027-01-02 (plain GET). /he/grade-<n> on that
// site redirects, so link these. Set KDM_HE_LIVE to false and the page builds without the line.
export const KDM_HE_LIVE = true;
export const KDM_HE_GRADES = [
  { href: 'https://kidsdomath.com/he/math-games-for-grade-1', label: 'לכיתה א׳' },
  { href: 'https://kidsdomath.com/he/math-games-for-grade-3', label: 'לכיתה ג׳' },
];
export function kdmHeLine(live = KDM_HE_LIVE) {
  if (!live) return '';
  const links = KDM_HE_GRADES.map((g) => `<a href="${g.href}" style="display:inline-flex;align-items:center;min-height:44px;padding:0 6px">${g.label}</a>`).join(' &middot; ');
  return `<p id="kdm-he" style="margin:12px 0 0">לומדים גם חשבון? באתר השני שלנו, <bdi dir="ltr">KidsDoMath</bdi>, יש משחקי חשבון בעברית: ${links}</p>\n`;
}
