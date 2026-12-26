# Voice provenance (per clip)

- `baseline-2026-11-22.csv`: every audio clip as it was on origin/main before the voice-licence redo (file, family,
  voice, sha1 of the file). Voices come from the 2026-11-22 provenance log (generators, git history, acoustic
  classifier); `unknown` = not settled.
- `ship-<k>.csv`: the clips that batch k (branch fix/voice-ship-k) replaced: final voice and speed, licence, gate
  result, `sha1` of the shipped file, `old_voice`/`old_sha1` of the file it replaced, and the render evidence.
- `ship-<k>.md`: the batch log (counts, clips that failed the whisper gate in every voice, kept exceptions).

`node tools/voice-final-check.mjs` lists every clip by voice from these files (matched by sha1 of the bytes on disk) and
fails while a clip is on amy, lessac, hfc_female or ryan. `src/__tests__/voiceShip.test.js` checks every batch present.
`held-by-owner*.txt` (`held-by-owner.txt`, plus one file per batch that holds clips, e.g. `held-by-owner-ship7.txt`, so
batches never edit the same file): clips the owner keeps on their old voice until they have listened (one `<file> | <date> | <why>` per
line). The check lists them as HELD and does not fail on them (also with `--strict`) while their bytes are the baseline
file; remove the line when the owner clears the clip and ship its re-render in a batch.
`ship-10.csv` (Sound Pairs, `scripts/pairs-audio.py`): the first batch with clips that did not exist before; those rows say
`new clip` in `old_voice` and have no `old_sha1`. `src/__tests__/soundPairsVoice.test.js` reads the voice of both words of
every pair from the last row of each file: a pair with two voices or two speeds fails.
`heard.csv` (`scripts/clip-rerecord.py`): clips that were recorded again because they were unclear, with how many of six hearings
(three speech models, two windows each) equal the clip's own text. `src/__tests__/clipHeard.test.js` wants five of six and the
exact bytes; `scripts/clip-rerecord.py --check` listens again. Hearings are evidence, not proof: a person should listen too.
