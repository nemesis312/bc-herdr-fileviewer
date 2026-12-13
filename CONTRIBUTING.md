# Contributing

Thanks for helping. For anything bigger than a small fix, please open an issue first so we can agree on the approach before you write code.

## Set up

1. Fork the repo and clone your fork.
2. Create a branch from `main`.
3. With Herdr open, run `npm run install-mods`. The [README](README.md#what-the-installer-changes) lists what it changes.

Herdr's own reference for writing mods is on your machine, matched to your version: `~/.config/herdr-app/AGENTS.md` and `herdr.d.ts`.

## Where things are

| Path | What it is |
|---|---|
| `mods/md-viewer/main.js` | Entry point: viewer in a pane, picker in an overlay |
| `mods/md-viewer/viewer.js` | Raw and Preview, and reloading |
| `mods/md-viewer/picker.js` | File list and search field |
| `mods/md-viewer/open.js` | Opens a file in its tab's viewer. The Files clone gets a copy |
| `mods/md-viewer/link.js` | Cmd-click in terminals |
| `mods/md-viewer/paths.js` | Path and search logic, without Herdr imports so Node can test it |
| `scripts/install.mjs` | Installer |

## Before you open a pull request

```sh
npm test
herdr-app check mods/md-viewer
npm run install-mods
```

Then try your change in Herdr. `herdr-app check` only loads the mod once, so it misses most visual and timing bugs. CI can't run Herdr, so it only runs `npm test`.

Please keep to these rules:

- The mod stays read-only. It never writes to the user's documents.
- Treat Markdown content as untrusted. Links and HTML in a document must not run anything.
- No runtime dependencies.
- The installer must be safe to run twice, and must never overwrite something it didn't create.
- Put logic that doesn't need Herdr in `paths.js`, with a test.
- Don't commit screenshots that show private paths, names or projects.

## Pull request rules

`main` is protected. A pull request can be merged when:

- The `test` check passes.
- @nemesis312 has approved it. Pushing new commits cancels the approval.
- Every review conversation is resolved.

Nobody can push directly to `main`, force-push it or delete it, except the maintainer. Pull requests are squashed into one commit, so write the title as a [conventional commit](https://www.conventionalcommits.org), such as `fix: keep scroll position on reload`.

Keep each pull request to one change. By contributing, you agree that your work is released under the [MIT license](LICENSE).

## Security

Please don't report vulnerabilities in a public issue. Use [private reporting](https://github.com/nemesis312/bc-herdr-fileviewer/security/advisories/new) instead.
