import assert from "node:assert/strict";
import test from "node:test";
import { dirname, isMarkdown, linkTarget, normalize, resolvePath, search, tabKey } from "../mods/md-viewer/paths.js";

test("isMarkdown", () => {
  for (const path of ["a.md", "A.MD", "x/y.markdown"]) assert.ok(isMarkdown(path), path);
  for (const path of ["a.mdx", "md", "a.md.txt", "a.md/b"]) assert.ok(!isMarkdown(path), path);
});

test("normalize and dirname", () => {
  assert.equal(normalize("/a/./b/../c.md"), "/a/c.md");
  assert.equal(normalize("/../../a"), "/a");
  assert.equal(dirname("/a/b.md"), "/a");
  assert.equal(dirname("/b.md"), "/");
});

test("resolvePath handles terminal spellings", () => {
  const at = { cwd: "/w/repo", home: "/home/me" };
  const cases = {
    "/x/a.md": "/x/a.md",
    "docs/a.md": "/w/repo/docs/a.md",
    "../a.md:12": "/w/a.md",
    "./a.md:12:4": "/w/repo/a.md",
    "a.md:5-12": "/w/repo/a.md",
    "a.md#L5-L12": "/w/repo/a.md",
    "~/a.md": "/home/me/a.md",
    "file:///x/my%20notes.md": "/x/my notes.md",
    "file://host/x/a.md": "/x/a.md",
  };
  for (const [raw, path] of Object.entries(cases)) assert.equal(resolvePath(raw, at), path, raw);
  assert.equal(resolvePath("a.md", {}), null);
  assert.equal(resolvePath("~/a.md", { cwd: "/w" }), null);
  assert.equal(resolvePath("~someone/a.md", at), null);
  assert.equal(resolvePath("file:///%zz.md", at), null);
});

test("tabKey drops the machine", () => {
  assert.equal(tabKey("vps/t1"), "t1");
  assert.equal(tabKey("t1"), "t1");
  assert.equal(tabKey(undefined), undefined);
});

test("linkTarget only follows web links and Markdown files", () => {
  const from = "/w/docs/index.md";
  assert.deepEqual(linkTarget("https://x.dev/a.md", from), { kind: "external", url: "https://x.dev/a.md" });
  assert.deepEqual(linkTarget("../READ%20ME.md#setup", from), { kind: "markdown", path: "/w/READ ME.md" });
  assert.deepEqual(linkTarget("file:///x/a.md", from), { kind: "markdown", path: "/x/a.md" });
  for (const url of ["#setup", "javascript:alert(1)", "ssh://x/a.md", "file:///Applications/X.app", "run.sh", "%zz.md"])
    assert.deepEqual(linkTarget(url, from), { kind: "none" }, url);
});

test("search ranks names first, then shallow paths", () => {
  const files = ["docs/plan/notes.md", "docs/plan.md", "README.md", "a/b/plan.md"];
  assert.deepEqual(search(files, ""), ["README.md", "docs/plan.md", "a/b/plan.md", "docs/plan/notes.md"]);
  assert.deepEqual(search(files, "PLAN"), ["docs/plan.md", "a/b/plan.md", "docs/plan/notes.md"]);
  assert.deepEqual(search(files, "docs notes"), ["docs/plan/notes.md"]);
  assert.deepEqual(search(files, "zzz"), []);
});
