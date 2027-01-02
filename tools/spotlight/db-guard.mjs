// The daily job without a usable database address. It used to print one line and end green, so a lost or broken repo secret
// would have left the game and the word of the day standing still behind a row of green runs. On GitHub the run now ends red;
// on a developer machine it still only says so.
export function dbProblem(url) {
  if (!url) return 'DATABASE_URL is not set: nothing was judged (add the repo secret).';
  if (!/^postgres(ql)?:\/\/[^\s'"]+$/.test(url)) return 'DATABASE_URL is not a bare connection string (it must start with postgresql://, no psql prefix, no quotes): nothing was judged.';
  return '';
}
export const exitCodeFor = (env) => (env?.GITHUB_ACTIONS === 'true' ? 1 : 0);
