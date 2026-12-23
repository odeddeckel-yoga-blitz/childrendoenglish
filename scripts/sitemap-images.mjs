// Picture entries for the sitemap: a word page lists its own picture (the first /images/ photo on the page), so Google
// Images can tie the picture to the page (owner 12-23). Other pages show many shared pictures and get none.
export function sitemapImage(urlPath, html, site) {
  if (!/^\/vocabulary\/[^/]+\/[^/]+\/$/.test(urlPath) || /\/(hebrew|spanish)\/$/.test(urlPath)) return '';
  const src = html.match(/<img [^>]*src="(\/images\/[a-z0-9-]+\.webp)"/i)?.[1];
  return src ? `\n    <image:image><image:loc>${site}${src}</image:loc></image:image>` : '';
}
