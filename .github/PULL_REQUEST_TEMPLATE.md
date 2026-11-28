## What this changes

<!-- One or two sentences. Why, not just what — the diff already shows the what. -->

## Checks

- [ ] `npm test` passes.
- [ ] `bash scripts/e2e.sh` passes (browser gates).
- [ ] `npm run release:check` run if a shipped file changed — the cache stamp is
      re-stamped and CI fails when it's stale.
- [ ] No runtime dependency added (`package.json` still has no `dependencies`), and
      anything new in `devDependencies` is recorded in `docs/DEPS.md` with its licence.
- [ ] No runtime network call added — no CDN, no remote model, no analytics.
- [ ] Photos still never leave the device.
- [ ] Docs updated in this same commit, including `PLAN.md` if the design moved, and
      any claim in the README that this change makes untrue.
- [ ] I read `AGENTS.md`, and this doesn't contradict it.

## Notes for the reviewer

<!-- Anything you're unsure about, or a trade-off you made deliberately. -->
