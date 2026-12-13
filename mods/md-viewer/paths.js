// Pure path and search helpers. No Herdr imports, so Node can test them.

export const isMarkdown = (path) => /\.(md|markdown)$/i.test(path);

export const basename = (path) => path.split("/").pop();

export function dirname(path) {
  const at = path.lastIndexOf("/");
  return at <= 0 ? "/" : path.slice(0, at);
}

/** Collapses "." and ".." in an absolute path. */
export function normalize(path) {
  const out = [];
  for (const part of path.split("/")) {
    if (part === "..") out.pop();
    else if (part && part !== ".") out.push(part);
  }
  return "/" + out.join("/");
}

/** A path as text in a terminal or document, made absolute. Null when it can't be. */
export function resolvePath(raw, { cwd, home } = {}) {
  let path = raw.trim();
  if (/^file:/i.test(path)) {
    path = path.replace(/^file:(\/\/[^/]*)?/i, "").replace(/[?#].*$/, "");
    try { path = decodeURIComponent(path); } catch { return null; }
  } else {
    // docs/a.md:12, docs/a.md:12:4, docs/a.md:5-12, docs/a.md#L5-L12
    path = path.replace(/(\.(?:md|markdown))(?::\d+(?:[:-]\d+)?|#L\d+(?:-L?\d+)?)$/i, "$1");
  }
  if (path === "~" || path.startsWith("~/")) return home ? normalize(home + path.slice(1)) : null;
  if (path.startsWith("~")) return null; // ~someone/…: only that machine's shell knows.
  if (path.startsWith("/")) return normalize(path);
  return cwd ? normalize(`${cwd}/${path}`) : null;
}

/** A tab's id without its machine: `vps/t1` there is `t1` on the machine itself, and renaming it changes the prefix. */
export const tabKey = (tab) => tab?.split("/").pop();

/** What a link inside a document points to. */
export function linkTarget(url, documentPath) {
  if (/^(https?|mailto):/i.test(url)) return { kind: "external", url };
  if (url.startsWith("#") || (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^file:/i.test(url))) return { kind: "none" };
  let target = url.replace(/[?#].*$/, "");
  if (!/^file:/i.test(target)) {
    try { target = decodeURIComponent(target); } catch { return { kind: "none" }; }
  }
  const path = resolvePath(target, { cwd: dirname(documentPath) });
  return path && isMarkdown(path) ? { kind: "markdown", path } : { kind: "none" };
}

/** Files matching every word, best first: file name matches, then shallow paths. */
export function search(files, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const depth = (path) => path.split("/").length;
  return files
    .filter((path) => words.every((word) => path.toLowerCase().includes(word)))
    .map((path) => ({ path, inName: words.every((word) => basename(path).toLowerCase().includes(word)) }))
    .sort((a, b) => Number(b.inName) - Number(a.inName) || depth(a.path) - depth(b.path) || a.path.localeCompare(b.path))
    .map(({ path }) => path);
}
