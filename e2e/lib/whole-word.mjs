// Does this English word itself stand in the text? Whole words only: "rat" does not stand in the Spanish "rata".
// Letters with accents count as letters ("jarrón" holds no "jarr"). Used by the game specs and by unit tests (no browser needed).
export function standsIn(word, text) {
  return new RegExp(`(?<![\\p{L}\\p{M}])${word}(?![\\p{L}\\p{M}])`, 'iu').test(text);
}
