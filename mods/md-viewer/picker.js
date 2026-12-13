import { div } from "gpui-kit";
import { Input, InputState, ScrollHandle, h_flex, v_flex } from "gpui-base";
import { checking, closeOverlay, exec, focused, panes, spaces, theme } from "herdr";
import { openMarkdown } from "./open.js";
import { basename, search } from "./paths.js";

const MAX_FILES = 5000, MAX_ROWS = 100;
// Build output and dependencies, plus other apps' data when the folder is the home one.
const SKIP = [".git", "node_modules", "vendor", "dist", "build", "target", "Pods", "DerivedData", ".venv", "venv", ".next", ".astro", ".cache", "Library"];

/** Markdown files of the repo `folder` is in, or of the folder itself. */
async function listMarkdown(folder, on) {
  const prune = SKIP.flatMap((name, i) => [...(i ? ["-o"] : []), "-name", name]);
  // One file over the limit tells a full list from a cut one. `test -d` because find's own
  // exit code also covers folders it may not enter, which shouldn't lose the rest.
  // Outside a repo (the home folder, say) tools' hidden folders would fill the list first.
  const script = `cd -- "$1" || exit 1; shift
if root=$(git rev-parse --show-toplevel 2>/dev/null); then cd -- "$root"; else set -- -name '.?*' -prune -o "$@"; fi
pwd; find . -maxdepth 10 "$@" 2>/dev/null | head -n ${MAX_FILES + 1}`;
  const r = await exec("sh", ["-c", script, "md-viewer", folder, "-type", "d", "(", ...prune, ")", "-prune", "-o", "(", "-type", "f", "-o", "-type", "l", ")", "(", "-iname", "*.md", "-o", "-iname", "*.markdown", ")", "-print"], { on });
  if (r.code !== 0) throw new Error("Can't open this folder");
  const [root, ...files] = r.stdout.split("\n").filter(Boolean);
  return { root, files: files.map((path) => path.replace(/^\.\//, "")) };
}

/** Where the tab's terminal is now. A space's own folder is only where it was started. */
function location() {
  const at = focused(), space = spaces().find((each) => each.active);
  const mine = panes().filter((each) => each.tab === at?.tab && each.cwd);
  const pane = mine.find((each) => each.focused) ?? mine[0];
  return { folder: pane?.cwd || at?.cwd || space?.folder, on: space?.machine ?? null, tab: at?.tab };
}

export class Picker {
  constructor(props) {
    this.overlay = props?.overlay;
    this.files = [];
    this.at = 0;
    this.state = "loading";
  }

  init(cx) {
    Object.assign(this, location());
    this.scroll = ScrollHandle.new();
    this.input = InputState.new({ placeholder: "Find a Markdown file…" });
    this.input.on("change", (_event, cx) => { this.at = 0; this.scroll.scroll_to_item(0); cx.notify(); });
    this.input.on("submit", () => this.choose(this.rows()[this.at]));
    this.input.focus();
    if (checking()) return;
    cx.spawn(async (cx) => {
      try {
        if (!this.folder) throw new Error("This tab has no folder");
        const { root, files } = await listMarkdown(this.folder, this.on);
        this.folder = root;
        this.limited = files.length > MAX_FILES;
        this.files = files.slice(0, MAX_FILES);
        this.state = "ready";
      } catch (error) {
        this.state = "failed";
        this.error = String(error?.message ?? error);
      }
      cx.notify();
    });
  }

  rows() {
    return search(this.files, this.input.value()).slice(0, MAX_ROWS);
  }

  choose(path) {
    if (!path) return;
    closeOverlay(this.overlay);
    openMarkdown({ path: `${this.folder.replace(/\/$/, "")}/${path}`, on: this.on, tab: this.tab });
  }

  move(by, count, cx) {
    if (count) this.at = (this.at + by + count) % count;
    this.scroll.scroll_to_item(this.at);
    cx.stop_propagation();
    cx.notify();
  }

  render() {
    const t = theme(), rows = this.rows();
    this.at = Math.max(0, Math.min(this.at, rows.length - 1));
    const note = this.state === "loading" ? "Looking for Markdown files…"
      : this.state === "failed" ? this.error
      : !this.files.length ? `No Markdown files in ${this.folder}`
      : [!rows.length && "No matches", this.limited && `Only the first ${MAX_FILES} files are searched`].filter(Boolean).join(". ");
    return v_flex().id("md-picker").w_full().p(14).gap(10).bg(t.popover).text_color(t.foreground).text_size(13)
      .on_key_down((event, cx) => {
        if (event.key === "escape") closeOverlay(this.overlay);
        else if (event.key === "down") this.move(1, rows.length, cx);
        else if (event.key === "up") this.move(-1, rows.length, cx);
      })
      .child(h_flex().h(36).flex_none().px(10).items_center().rounded(9).border_1().border_color(t.accent).bg(t.background)
        .child(Input.new(this.input).flex_1().h_full().text_size(13).text_color(t.foreground)))
      .when(rows.length > 0, (el) => el.child(v_flex().id("md-picker-list").max_h(384).overflow_y_scroll().track_scroll(this.scroll)
        .children(rows.map((path, i) => h_flex().id(`md-file-${path}`).h(32).flex_none().px(10).gap(10).items_center().rounded(7).cursor_pointer()
          .when(i === this.at, (row) => row.bg(t.selected))
          .when(i !== this.at, (row) => row.hover((s) => s.bg(t.hover)))
          .on_click(() => this.choose(path))
          .child(div().flex_none().max_w(300).truncate().child(basename(path)))
          .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(t.dim).child(path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : ""))))))
      .when(Boolean(note), (el) => el.child(div().px(10).py(4).text_size(12).text_color(t.dim).child(note)));
  }
}
