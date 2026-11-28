# Security

## Reporting a vulnerability

Use GitHub's private vulnerability reporting:
<https://github.com/rvasilev/stickerface/security/advisories/new> — or the Security tab →
*Report a vulnerability*. Please don't open a public issue for anything exploitable.

A useful report says what you did, what happened, the browser and OS with versions,
and whether it needs a particular kind of file. A minimal reproduction beats a
description.

## What this app is, for threat-modelling

StickerFace is a static site: HTML, CSS and JavaScript served from GitHub Pages. There
is no server, no account, no telemetry, and no runtime network call. A photo is read
with the File API, decoded into a canvas, edited, and exported locally — it never leaves
the device. So the bugs that matter are the ones that break that promise:

- Anything that causes photo pixels, or derived data such as EXIF/GPS, to leave the
  device.
- Anything that survives an export that shouldn't. Stripping EXIF is deliberate; a
  leak through an export path is a security bug, not a cosmetic one.
- Cross-site scripting, particularly via a file name, an EXIF field, or a sticker name.
- Service-worker or cache poisoning: a stale or substituted `sw.js` serving old or
  altered bytes.
- Anything in the deploy path that could publish bytes other than the ones CI verified.

## Out of scope

- GitHub, GitHub Pages, GitHub Actions, or your browser being compromised.
- Upstream bugs in the actions this repo uses — for example the artifact-visibility
  race in `actions/deploy-pages` documented in `AGENTS.md`. Report those upstream;
  they're worked around here, not owned here.
- Anything that needs both a malicious file the user chose to open and an unpatched
  browser exploit.

## Supported versions

The live site at <https://rvasilev.github.io/stickerface/> and the `main` branch. That's
all of it: there are no releases and no back-ports. A fix ships when `main` is green and
deployed.

## What happens to your report

I'll acknowledge within about a week, tell you whether it's in scope, and credit you in
the fix unless you'd rather stay anonymous. There is no bounty — this is an unpaid solo
project, and it's better to say that up front than to let you assume otherwise.
