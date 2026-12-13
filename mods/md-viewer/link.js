// Cmd-click on a .md path in a terminal.
import { exec } from "herdr";
import { openMarkdown } from "./open.js";
import { resolvePath } from "./paths.js";

export async function handleLink({ link, source }) {
  const on = source.machine;
  let path = link.path;
  if (!path) {
    // Herdr verifies local paths itself: none here means the file is missing.
    if (!on) return "pass";
    const home = link.raw.startsWith("~") ? (await exec("sh", ["-c", 'printf %s "$HOME"'], { on })).stdout : null;
    path = resolvePath(link.raw, { cwd: source.cwd, home });
  }
  if (!path) return "pass";
  return openMarkdown({ path, on, tab: source.tab ?? undefined, pane: source.pane ?? undefined }) ? "handled" : "pass";
}
