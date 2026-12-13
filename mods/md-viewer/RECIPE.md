# Markdown viewer

A read-only pane beside the terminal that shows a Markdown file as rendered text or highlighted source, and a searchable picker to open one.

## What you see

- **Header**, 36px with a bottom border: file name, its full path in `dim` (with the machine's name in front when remote), and a two-part `Raw | Preview` switch on the right. The active part has a `selected` background.
- **Preview**: native Markdown at 14px with 20px side padding.
- **Raw**: a code view with line numbers and soft wrap, in the terminal font and theme colors.
- **Picker**: a 640px popup at the top with a 36px search field and 32px rows (file name, then its folder in `dim`).

## How it behaves

- Opening a file splits the tab to the right. If the tab already has a viewer, it switches to the new file. The keyboard stays in the terminal.
- The last view chosen is used for the next file. The first is Preview.
- The file is re-read while its tab is shown: every 1.5 s here, every 5 s on another machine. If it disappears, the last text stays with a notice.
- Picker: up and down move, Enter opens, Esc closes, clicking a row opens it.
- Links to Markdown files open in the viewer; `http`, `https` and `mailto` open in the default app; others do nothing.

## Built from

- One mod. `main.js` makes a `Viewer` when its props have a `tab`, else a `Picker`.
- `open.js` writes `{path, on}` per tab to shared `md-viewer.files`, (without the machine prefix), then runs `pane.split {mod, props: {tab}}` when the tab has no viewer, and `pane.focus` to give the keyboard back.
- `link.js` with a `link_handlers` rule for `.md` and `.markdown`.
- `TextView.markdown(...).raw_html(false)` and a readonly `EditorState` with `language: "markdown"`.
- Programs it runs: `sh`, `git` and `find` for the picker, and `open` (or `xdg-open`) for web links.

## Watch out

- `init`'s first argument doesn't hold the props. Call `props()`.
- A space's `folder` is where it was started. Use the pane's `cwd`.
- Herdr's UI font (Geist) has no bold or italic. Preview uses the system font on macOS.
- Create and update `EditorState` in callbacks, never in `render`.
- Shipped layouts can't take link handlers: the layout must be a personal one.
- `TextView` draws no images, remote or local.
- `readTextFile` stops at 1 MiB.

## Done when

- `herdr-app check` passes and `herdr-app status` shows no errors.
- Opening two files in one tab leaves one viewer, showing the second.
- Editing the open file on disk updates both views.
- `<script>` in a document shows as text.
