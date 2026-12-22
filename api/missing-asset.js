// A file that is not under /assets/ (an old build's chunk asked for after a deploy). vercel.json gives /assets/(.*) a one-year
// immutable cache by address, 404s included, so a browser could keep "not found" for a year. Rewrites run only when no file
// matches, and a function's own Cache-Control wins over vercel.json, so real files keep the year and this answer is never stored.
export default function handler(req, res) {
  res.statusCode = 404;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('Not found');
}
