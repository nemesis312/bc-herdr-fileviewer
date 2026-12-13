// Opens a Markdown file in its tab's viewer pane, making the pane when there is none.
import { focused, machines, panes, run, setShared, shared, spaces } from "herdr";
import { tabKey } from "./paths.js";

const VIEWER = "md-viewer";
/** { [tabKey]: { path, on } }: what each tab's viewer shows. Persisted, so it survives restarts. */
export const FILES = "md-viewer.files";

/** `on`: the file's machine, null here. `pane`: split this pane (default: the tab's focused one). */
export function openMarkdown({ path, on = null, tab = focused()?.tab, pane }) {
  const tabs = spaces().flatMap((space) => space.tabs.map((each) => each.id));
  if (!tabs.includes(tab)) return false; // Closed meanwhile.
  let files = shared(FILES) ?? {};
  // Forget closed tabs, but only when every machine's tabs are known.
  if (machines().every((each) => each.layout === "ready")) {
    const open = new Set(tabs.map(tabKey));
    files = Object.fromEntries(Object.entries(files).filter(([key]) => open.has(key)));
  }
  setShared(FILES, { ...files, [tabKey(tab)]: { path, on } });
  if (focused()?.tab !== tab) run("tab.select", { id: tab });
  const mine = panes().filter((each) => each.tab === tab);
  if (mine.some((each) => each.mod === VIEWER)) return true;
  pane ??= (mine.find((each) => each.focused) ?? mine[0])?.pane;
  run("pane.split", { direction: "right", ...(pane ? { pane } : {}), mod: VIEWER, props: { tab: tabKey(tab) } });
  // The new pane takes the keyboard but has no use for it: typing stays where it was.
  if (pane) run("pane.focus", { pane });
  return true;
}
