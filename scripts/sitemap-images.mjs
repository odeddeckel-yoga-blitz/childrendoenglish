// Picture entries for the sitemap: a word page lists its own picture (/images/<word>.webp, when the page shows it), so
// Google Images can tie the picture to the page. Other pages show many shared pictures and get none; a word page
// without its own photo gets none either (the pictures of its quick check belong to other words).
export function sitemapImage(urlPath, html, site) {
  const id = urlPath.match(/^\/vocabulary\/[^/]+\/([^/]+)\/$/)?.[1];
  if (!id || id === 'hebrew' || id === 'spanish') return '';
  const src = `/images/${id}.webp`;
  return html.includes(`<img src="${src}"`) ? `\n    <image:image><image:loc>${site}${src}</image:loc></image:image>` : '';
}
