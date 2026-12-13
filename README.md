# bc-herdr-fileviewer

A file viewer for the [Herdr](https://herdr.dev) desktop app. It opens Markdown files beside your terminal, rendered or as source. In Herdr, the mod is called **md-viewer**.

[![CI](https://github.com/nemesis312/bc-herdr-fileviewer/actions/workflows/ci.yml/badge.svg)](https://github.com/nemesis312/bc-herdr-fileviewer/actions/workflows/ci.yml)

| Preview | Raw |
|---|---|
| ![A Markdown file rendered in the viewer](docs/images/preview.png) | ![The same file as highlighted source](docs/images/raw.png) |

## Install

You need:

- The Herdr desktop app. Tested on version 0.1.21 for macOS only.
- The `herdr-app` command. Check with `herdr-app status`, which must work while Herdr is open.
- [Node.js](https://nodejs.org) 20 or newer, and Git.

With Herdr open, run:

```sh
git clone https://github.com/nemesis312/bc-herdr-fileviewer.git
cd bc-herdr-fileviewer
npm run install-mods
```

There are no packages to install first. Herdr loads the mod right away, without a restart. Press `Cmd+Shift+M` to try it.

> [!IMPORTANT]
> The installer switches you to a copy of Herdr's `main` layout, because Herdr's own layouts are read-only. If you use a layout of your own, see [Keep your own layout](#keep-your-own-layout).

### What the installer changes

Everything is in `~/.config/herdr-app`:

1. Copies the mod to `mods/md-viewer`.
2. Clones Herdr's Files mod as `mods/bc-files`, with two changes: Markdown files open in the viewer, and the panel stays on the terminal's folder while the viewer has focus.
3. Clones the `main` layout as `layouts/bc-main.json`, uses `bc-files` in it, turns on terminal links, and switches to it the first time.
4. Saves a backup of `keys.json`, then adds `cmd-shift-m` to it. If you already use that key, it is left alone.

Two side effects to know about:

- The two clones don't receive Herdr's updates. See [Update](#update).
- Once `keys.json` has been edited, Herdr no longer adds new default shortcuts to it.

Herdr mods are not sandboxed. This one runs `sh`, `git` and `find` to list files, and `open` for web links. It makes no network requests and never writes to your documents.

### Keep your own layout

After running the installer, switch back to your layout:

```sh
herdr-app do layout.switch '{"name":"YOUR-LAYOUT"}'
```

The shortcut and the command palette work in any layout. For terminal links, add this to the root of `layouts/YOUR-LAYOUT.json`:

```json
"link_handlers": ["md-viewer"]
```

For the Files panel, change `"mod": "files"` to `"mod": "bc-files"` in the same file.

## Use

| Open a file from | How |
|---|---|
| Keyboard | `Cmd+Shift+M`, type to filter, arrows and Enter |
| Command palette | "Open Markdown file" |
| Terminal | Cmd-click a `.md` path |
| Files panel | Click a `.md` file |

- Switch between **Raw** and **Preview** in the header. The next file opens in the view you used last.
- Each tab has one viewer. Opening another file reuses it.
- The file reloads when it changes: within about 2 seconds here, about 5 on a remote machine.
- Links to other Markdown files open in the viewer. `http`, `https` and `mailto` links open in your default app. Other links do nothing.
- Embedded HTML shows as plain text.

### Limits

- Images show as blank space in Preview, because Herdr's renderer doesn't load them.
- Files over 1 MB can't be opened (a Herdr limit).
- Herdr doesn't make bare file names clickable in the terminal: `docs/plan.md` and `./README.md` work, `README.md` doesn't.
- The picker lists the repo your terminal is in, or its folder outside a repo. It skips `.git`, `node_modules`, `vendor`, `dist`, `build`, `target`, `Library` and similar folders, plus all hidden folders outside a repo. It looks 10 levels deep and stops at 5,000 files.
- Files on remote machines are supported in code but haven't been tested on a real one yet.

## Update

```sh
git pull
npm run install-mods
```

To rebuild the two clones after a Herdr update:

1. Switch to the original layout: `herdr-app do layout.switch '{"name":"main"}'`
2. Delete `mods/bc-files` and `layouts/bc-main.json`, and `layouts["bc-main"]` from `settings.json` if it's there. Changes you made to the clones are lost.
3. Run `npm run install-mods`.

## Uninstall

1. Switch to another layout: `herdr-app do layout.switch '{"name":"main"}'`
2. In `~/.config/herdr-app`, delete `mods/md-viewer`, `mods/bc-files` and `layouts/bc-main.json`.
3. Remove the `cmd-shift-m` line from `keys.json`, and `layouts["bc-main"]` from `settings.json` if it's there.

## Troubleshooting

| Problem | Try |
|---|---|
| `herdr-app: command not found` | Herdr puts it in `~/.local/bin`. Add that folder to your `PATH`. |
| The installer stops at the first step | Open Herdr and run it again. |
| "isn't what this script expects (a newer Herdr?)" | Your Herdr version changed the Files mod. Please [open an issue](https://github.com/nemesis312/bc-herdr-fileviewer/issues/new/choose) with your version. |
| Something looks broken in Herdr | `herdr-app status` lists errors. `Ctrl+Alt+Shift+Escape` is Herdr's reset: it goes back to the default layout and sets your shown layout and `keys.json` aside. |

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). This project is not affiliated with Herdr.
