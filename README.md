# bc-herdr-mods

Mods for the [Herdr](https://herdr.dev) desktop app. Built and tested on Herdr 0.1.21 for macOS.

## md-viewer

Reads Markdown files in a pane to the right of the terminal, with a **Raw | Preview** switch. It is read-only and never writes to your documents.

Open a file in any of these ways:

| From | How |
|---|---|
| Keyboard | `Cmd+Shift+M`, type to filter, arrows and Enter |
| Command palette | "Open Markdown file" |
| Terminal | Cmd-click a `.md` path |
| Files panel | Click a `.md` file |

- Each tab has one viewer. Opening another file reuses it.
- A file opens in the view you used last; the first time, that's Preview.
- The file reloads when it changes: within about 2 seconds here, about 5 on a remote machine.
- Links to other Markdown files open in the viewer. `http`, `https` and `mailto` links open in your default app. Other links do nothing.
- Embedded HTML shows as plain text.

### Install

Herdr must be running, and Node must be installed.

```sh
npm run install-mods
```

The script can be run again after an update. It changes these things in `~/.config/herdr-app`:

1. Copies the mod to `mods/md-viewer`.
2. Clones Herdr's Files mod as `mods/bc-files`, with two changes: Markdown files open in the viewer, and the panel stays on the terminal's folder while the viewer has focus.
3. Clones the `main` layout as `layouts/bc-main.json`, uses `bc-files` in it, turns on the terminal link handler, and switches to it the first time. Herdr's own layouts are read-only, so this needs a clone.
4. Adds `cmd-shift-m` to `keys.json` after saving a backup next to it. If the key is already in use, it is left alone.

The two clones don't receive Herdr's updates. To rebuild them from the current Herdr version, switch to the `main` layout, delete `mods/bc-files` and `layouts/bc-main.json`, delete `layouts["bc-main"]` from `settings.json` if it's there, and run the script again. Changes you made to the clones are lost.

Once `keys.json` has been edited, Herdr no longer adds new default shortcuts to it.

### Uninstall

1. Switch to the `main` layout: `herdr-app do layout.switch '{"name":"main"}'`.
2. Delete `mods/md-viewer`, `mods/bc-files` and `layouts/bc-main.json` from `~/.config/herdr-app`.
3. Remove the `cmd-shift-m` line from `keys.json`, and `layouts["bc-main"]` from `settings.json` if it's there.

### Limits

- Images show as blank space in Preview: Herdr's renderer doesn't load them, so a document can't contact a server either.
- Files over 1 MB can't be opened (a Herdr limit).
- Herdr doesn't make bare file names clickable in the terminal: `docs/plan.md` and `./README.md` work, `README.md` doesn't.
- The picker lists the repo the terminal is in, or its folder outside a repo. It skips `.git`, `node_modules`, `vendor`, `dist`, `build`, `target`, `Library` and similar folders, plus all hidden folders outside a repo, looks 10 levels deep and stops at 5,000 files.

## Development

```sh
npm test                          # path and search logic
herdr-app check mods/md-viewer    # loads the mod once
npm run install-mods              # Herdr reloads it in place
herdr-app shot out.png            # what the window shows
```
