# Contributing

StickerFace does one thing — put a sticker over a face, in the browser, with nothing
uploaded — and it holds a hard line on dependencies and privacy. That line is the whole
contribution guide; everything below follows from it.

## What I'll accept

- Bug fixes, with a test that fails before the fix and passes after it.
- Accessibility fixes: labels, focus order, contrast, touch target size.
- Performance work that keeps the exported bytes identical.
- New stickers or emoji, if they're openly licensed — see `assets/emoji/ATTRIBUTION.md`
  and keep that file accurate. Attribution is not optional here: if it's someone else's
  work, they get named and linked.

## What I'll decline

- **Any runtime dependency.** `package.json` has no `dependencies` and that stays true;
  anything added has to be a `devDependency` and recorded in `docs/DEPS.md` with its
  licence. This isn't taste. A runtime dependency is what turns an offline, installable,
  telemetry-free app into something else.
- **Any runtime network call** — no CDN fonts, no CDN libraries, no remote models, no
  error reporting. Everything ships from this repository or it doesn't ship.
- **Uploads, accounts, analytics.** The privacy claim in the README *is* the product.
- **A build step, bundler, or framework.** The app is plain ES modules loaded directly
  by the browser. `python3 -m http.server` is the entire toolchain.
- **Large refactors without an issue first.** Open an issue, agree on the shape, then
  send the diff. It saves us both a wasted branch.

## Before you open a pull request

1. `npm install`, then `npm test` — the unit suite.
2. `bash scripts/e2e.sh` — the browser gates. It starts its own server and needs a
   Chromium/Chrome it can find.
3. `npm run release:check` if you touched a shipped file. It re-stamps the service
   worker cache name, and CI fails when the stamp is stale — that stamp is how we know
   which revision is live.
4. Update the docs in the same commit as the code they describe. A stale rule is worse
   than no rule: the next person, human or agent, follows it.

Commit messages are imperative and prefixed (`fix:`, `docs:`, `test:`, `chore:`). Say
*why* in the body whenever the diff doesn't show it — the history is where the reasoning
lives, and the reasoning is the part that's expensive to rediscover.

## Read these first

`AGENTS.md` is the working rulebook — invariants, the CI and deploy model, conventions.
`PLAN.md` is the design record, including what was deliberately rejected and why.
`docs/DEPS.md` is the dependency and licence audit. All three are short, and a
contribution that contradicts one of them gets declined with a pointer to it.

## Review, and how long it takes

This is a solo, unpaid project, maintained alongside a full-time job. So: expect a reply
within about a week, and a nudge after that is welcome rather than rude. If a change
doesn't fit the scope, I'll say so in a sentence or two with the reason, and close it.
That's not a verdict on your work, and it's cheaper for you than a branch that sits.

## Security

Never report a vulnerability in a public issue — see `SECURITY.md`.

## Code of conduct

`CODE_OF_CONDUCT.md` applies to issues, pull requests, and every other project space.
