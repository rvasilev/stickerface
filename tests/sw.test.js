import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { computeCacheName, parsePrecacheList } from '../scripts/sw-cache-name.mjs';

const sw = readFileSync('sw.js', 'utf8');
// Parsed by the SAME function the release step uses. A local copy of this regex was the
// drift `scripts/sw-cache-name.mjs` warns about, and it carried the same defect: an
// apostrophe inside a comment pairs with the next quote and invents an entry.
const list = parsePrecacheList(sw);

describe('service worker precache list', () => {
  it('covers the shell, every module, and every emoji on disk', () => {
    const required = [
      './', './index.html', './manifest.json', './sw.js', './css/style.css',
      ...readdirSync('js').map((f) => './js/' + f),
      ...readdirSync('assets/emoji').filter((f) => f.endsWith('.svg')).map((f) => './assets/emoji/' + f),
      ...readdirSync('icons').filter((f) => f.endsWith('.png')).map((f) => './icons/' + f),
    ];
    const missing = required.filter((u) => !list.includes(u));
    // This is the "77 emoji, cached 76" guard. The picker fetches emoji on demand, so a
    // missing one is a face that cannot be hidden offline — and nothing else would notice.
    expect(missing).toEqual([]);
  });

  it('ignores comments, so an apostrophe in one cannot invent an entry', () => {
    // Regression, found by adding the sample photos: the parse took every quoted span in
    // the array literal, so a comment reading "the empty stage's samples ..." paired that
    // apostrophe with the next quote and produced the phantom entry `s samples work ...`,
    // which the release step then reported as a file that does not exist.
    const source = [
      'const PRECACHE = [',
      "  // the empty stage's samples work offline on a cold install",
      "  './js/a.js', './js/b.js',",
      '];',
    ].join('\n');
    expect(parsePrecacheList(source)).toEqual(['./js/a.js', './js/b.js']);
  });

  it('uses relative paths only, so the subpath deploy still caches', () => {
    // An absolute '/js/ui.js' would resolve to the origin root on GitHub Pages and 404,
    // leaving the installed app with no shell to boot from.
    for (const u of list) expect(u.startsWith('./')).toBe(true);
  });

  it('names its cache from the bytes of what it precaches, never by hand', () => {
    // The guard this replaces asserted the constant's SHAPE (`sf-v\d+`), which cannot fail
    // when the value is stale — decoration, not a guard. This recomputes the name from the
    // files on disk, so any change to a precached file without a re-stamp fails here
    // instead of silently reaching nobody: the browser installs a new worker only when
    // sw.js's bytes differ, so a stale name is a release that never ships.
    expect(sw).toMatch(/const CACHE = 'sf-[0-9a-f]{12}';/);
    expect(sw.match(/const CACHE = '([^']+)';/)[1]).toBe(computeCacheName());
    // The cleanup filter and the prefix must not drift apart: another project on the same
    // origin (user.github.io hosts many) keeps its caches because of that prefix.
    expect(sw).toMatch(/startsWith\(CACHE_PREFIX\)/);
  });

  it('re-fetches the precache past the HTTP cache, so a fresh install cannot store old bytes', () => {
    // addAll() fetches through the HTTP cache, and GitHub Pages sends max-age=600 on
    // everything. Within that window an install would otherwise fill the NEW cache with the
    // PREVIOUS release's bytes — a mixed-version install that looks successful.
    expect(sw).toMatch(/new Request\([^)]*\{ cache: 'reload' \}/);
  });
});
