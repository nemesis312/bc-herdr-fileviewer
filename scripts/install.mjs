// Installs md-viewer into the Herdr app. Safe to run again: each step skips what is already done.
// Herdr must be running. See README.md for what it changes and how to undo it.
import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const source = join(dirname(fileURLToPath(import.meta.url)), "..", "mods", "md-viewer");
const home = process.env.HERDR_APP_HOME ?? join(process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"), "herdr-app");
const at = (...parts) => join(home, ...parts);
const LAYOUT = "bc-main", FILES = "bc-files", KEY = "cmd-shift-m", ACTION = "mod.open:md-viewer";

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
const herdr = (...args) => execFileSync("herdr-app", args, { encoding: "utf8" });
const run = (command, args) => {
  const out = herdr("do", command, JSON.stringify(args));
  if (out.includes('"error"')) throw new Error(`${command}: ${out}`);
};
const say = (text) => console.log(`• ${text}`);

if (!existsSync(at("mods"))) throw new Error(`No Herdr app folder at ${home}`);
herdr("status"); // Fails here, before any change, when Herdr isn't running.

// 1. The viewer.
cpSync(source, at("mods", "md-viewer"), { recursive: true });
herdr("check", at("mods", "md-viewer"));
say("md-viewer installed");

// 2. A clone of the Files mod that sends Markdown to the viewer.
const filesMain = at("mods", FILES, "main.js");
const PATCHES = [
  { // A click on a Markdown file opens the viewer.
    from: "entry.dir ? this.toggle(path, cx) : this.show(path, cx)",
    to: "entry.dir ? this.toggle(path, cx) : isMarkdown(path) ? openMarkdown({ path: under(this.root, path), on: this.on }) : this.show(path, cx)",
  },
  { // A focused viewer has no folder: stay on its tab's terminal, not the space's first folder.
    from: "cwd: pane?.cwd || f?.cwd || space?.folder",
    to: "cwd: pane?.cwd || f?.cwd || panes().find(p => p.tab === f?.tab && p.cwd)?.cwd || space?.folder",
  },
];
const IMPORTS = 'import { openMarkdown } from "./open.js";\nimport { isMarkdown } from "./paths.js";\n';
const patch = (code, path) => PATCHES.reduce((out, { from, to }) => {
  if (out.includes(to)) return out;
  if (!out.includes(from)) throw new Error(`${path} isn't what this script expects (a newer Herdr?); nothing was changed in it. Update PATCHES in scripts/install.mjs`);
  return out.replace(from, () => to);
}, code.startsWith(IMPORTS) ? code : IMPORTS + code);
if (!existsSync(filesMain)) {
  const stock = at("mods", "files", "main.js");
  patch(readFileSync(stock, "utf8"), stock);
  run("mod.clone", { name: "files", as: FILES });
}
const code = readFileSync(filesMain, "utf8");
const patched = patch(code, filesMain);
copyFileSync(join(source, "open.js"), at("mods", FILES, "open.js"));
copyFileSync(join(source, "paths.js"), at("mods", FILES, "paths.js"));
if (patched !== code) writeFileSync(filesMain, patched);
herdr("check", at("mods", FILES));
say(`${FILES} ready (clone of Herdr's Files)`);

// 3. A clone of the main layout, with that Files mod and the terminal link handler.
const layoutPath = at("layouts", `${LAYOUT}.json`);
if (!existsSync(layoutPath)) run("layout.clone", { name: "main", as: LAYOUT }); // Also switches to it.
const layout = readJson(layoutPath);
const before = JSON.stringify(layout);
(function swap(node) {
  if (node.content?.mod === "files") node.content.mod = FILES;
  node.children?.forEach(swap);
})(layout);
layout.link_handlers = [...new Set([...(layout.link_handlers ?? []), "md-viewer"])];
if (JSON.stringify(layout) !== before) writeJson(layoutPath, layout);
say(`layout ${LAYOUT} ready (clone of main)`);

// 4. The shortcut.
const keysPath = at("keys.json");
const keys = readJson(keysPath);
const bound = keys.global?.[KEY];
if (bound === undefined) {
  const backup = at(`keys.json.before-md-viewer-${Date.now()}`);
  copyFileSync(keysPath, backup);
  keys.global = { ...keys.global, [KEY]: ACTION };
  writeJson(keysPath, keys);
  say(`${KEY} added (backup: ${backup})`);
} else if (bound === ACTION) say(`${KEY} already set`);
else console.warn(`! ${KEY} is already bound to ${JSON.stringify(bound)}; left as it is`);
