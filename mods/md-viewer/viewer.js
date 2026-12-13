import { div } from "gpui-kit";
import { Editor, EditorState, TextView, h_flex, v_flex } from "gpui-base";
import { checking, exec, focused, readTextFile, setShared, settings, shared, theme, window } from "herdr";
import { FILES, openMarkdown } from "./open.js";
import { basename, linkTarget, tabKey } from "./paths.js";

const MODE = "md-viewer.mode"; // The last view chosen, for the next file opened.
// Herdr's own UI font has no bold or italic, so Preview would show them as plain text.
const previewFont = () => {
  const font = settings().ui_font_family;
  return window()?.platform === "macos" && (!font || font === "Geist") ? ".SystemUIFont" : font;
};
const LOCAL_MS = 1500, REMOTE_MS = 5000, STUCK_MS = 60000;

export class Viewer {
  constructor({ tab }) {
    this.tab = tab;
    this.file = null;
    this.text = null;
    this.error = null;
  }

  init(cx) {
    this.sync(cx);
    if (checking()) return;
    // Polling, not watchFolder: it works on every machine, and a watch on the
    // file's folder would also wake for everything below it (node_modules).
    cx.timer.every(500, (cx) => {
      if (!this.file || window()?.visible === false || tabKey(focused()?.tab) !== this.tab) return;
      const wait = this.loading ? STUCK_MS : this.file.on ? REMOTE_MS : LOCAL_MS;
      if (Date.now() - this.triedAt >= wait) this.load(cx);
    });
  }

  /** Picks up a file another part of the mod asked this tab to show. */
  sync(cx) {
    const next = shared(FILES)?.[this.tab] ?? null;
    if (next?.path === this.file?.path && next?.on === this.file?.on) return;
    this.file = next;
    this.text = this.error = null;
    this.mode = shared(MODE) === "raw" ? "raw" : "preview";
    this.code?.release();
    this.code = null;
    if (next) this.load(cx);
  }

  load(cx) {
    const file = this.file;
    const load = (this.loading = {});
    this.triedAt = Date.now();
    cx.spawn(async (cx) => {
      let text = null, error = null;
      try {
        text = await readTextFile(file.path, { on: file.on });
        if (text === null) error = "This file no longer exists";
      } catch {
        error = file.on ? `Can't read this file on ${file.on} (over 1 MB, not text, or the machine is offline)` : "Can't read this file (over 1 MB, not text, or no permission)";
      }
      if (this.loading !== load) return; // Another file, or a retry, took over.
      this.loading = null;
      this.triedAt = Date.now();
      const changed = (text !== null && text !== this.text) || error !== this.error;
      if (text !== null) this.text = text;
      this.error = error;
      if (this.refreshCode() || changed) cx.notify();
    });
  }

  /** Keeps the Raw editor on the current text, font and theme; true when it made a new one, which needs a
   *  redraw. Needs a live host call: never from render. */
  refreshCode() {
    if (this.mode !== "raw" || this.text === null) return false;
    const t = theme(), { font_family } = settings();
    const syntax = { heading: t.ansi4, strong: t.ansi3, emphasis: t.ansi5, code: t.ansi2, quote: t.muted, list: t.ansi6, link: t.accent,
      keyword: t.ansi5, string: t.ansi2, comment: t.dim, function: t.ansi4, type: t.ansi3, number: t.ansi1, constant: t.ansi6 };
    const look = JSON.stringify([font_family, syntax]);
    if (this.code && this.look === look) {
      if (this.code.value() !== this.text) this.code.set_value(this.text);
      return false;
    }
    this.code?.release();
    this.look = look;
    this.code = EditorState.new({ language: "markdown", value: this.text, readonly: true, soft_wrap: true, font_family, syntax });
    return true;
  }

  setMode(mode, cx) {
    if (this.mode === mode) return;
    this.mode = mode;
    setShared(MODE, mode);
    this.refreshCode();
    cx.notify();
  }

  follow(url) {
    const target = linkTarget(url, this.file.path);
    if (target.kind === "markdown") openMarkdown({ path: target.path, on: this.file.on });
    else if (target.kind === "external") {
      const platform = window()?.platform;
      const [command, args] = platform === "windows" ? ["rundll32", ["url.dll,FileProtocolHandler", target.url]] : [platform === "macos" ? "open" : "xdg-open", [target.url]];
      exec(command, args).catch((error) => console.log("md-viewer: cannot open link", String(error)));
    }
  }

  modeButton(mode, label, t) {
    const on = this.mode === mode;
    return div().id(`md-mode-${mode}`).px(9).py(2).rounded(5).text_size(12).cursor_pointer()
      .text_color(on ? t.foreground : t.muted)
      .when(on, (el) => el.bg(t.selected).font_medium())
      .when(!on, (el) => el.hover((s) => s.text_color(t.foreground)))
      .on_click((_event, cx) => this.setMode(mode, cx))
      .child(label);
  }

  render(cx) {
    this.sync(cx);
    const t = theme(), { file } = this, font = previewFont();
    const message = (text) => div().p(16).text_color(t.dim).child(text);
    const body = () => {
      if (!file) return message("No file open. Use “Open Markdown file” in the command palette.");
      if (this.text === null) return message(this.error ?? "Loading…");
      if (!this.text.trim()) return message("This file is empty");
      if (this.mode === "raw") return this.code ? Editor.new(this.code).font_family(settings().font_family).text_size(settings().font_size).flex_1().min_h(0) : message("Loading…");
      return div().flex_1().min_h(0).px(20).py(12).text_size(14).when(Boolean(font), (el) => el.font_family(font))
        .child(TextView.markdown(`md-${file.on ?? ""}-${file.path}`, this.text).raw_html(false).selectable(true).scrollable(true).on_link_click((url) => this.follow(url)).size_full());
    };
    return v_flex().id("md-viewer").size_full().min_h(0).overflow_hidden().bg(t.background).text_color(t.foreground).text_size(13)
      .child(h_flex().h(36).flex_none().px(12).gap(8).items_center().border_b(1).border_color(t.border)
        .child(div().flex_none().max_w(260).truncate().font_medium().child(file ? basename(file.path) : "Markdown"))
        .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(t.dim).child(file ? `${file.on ? `${file.on}: ` : ""}${file.path}` : ""))
        .child(h_flex().flex_none().p(2).gap(2).rounded(7).bg(t.surface).border_1().border_color(t.border)
          .child(this.modeButton("raw", "Raw", t))
          .child(this.modeButton("preview", "Preview", t))))
      // The last text stays up when a reload fails; say so instead of showing it as current.
      .when(Boolean(this.error) && this.text !== null, (el) => el.child(div().flex_none().px(12).py(6).text_size(12).text_color(t.blocked).child(`${this.error}. Showing the last version read.`)))
      .child(body());
  }
}
