const { test } = require("node:test");
const assert = require("node:assert/strict");

const loaded = import("../menu.js");

const file = (name) => ({ name, path: `/d/${name}`, isDir: false });
const folder = (name) => ({ name, path: `/d/${name}`, isDir: true });

test("empty area offers Open in Terminal and Paste", async () => {
  const { emptyMenu } = await loaded;
  assert.deepEqual(emptyMenu().map((i) => i.id), ["terminal", "paste"]);
});

test("single file: Copy, Rename, Move to Trash", async () => {
  const { entryMenu } = await loaded;
  assert.deepEqual(entryMenu([file("a.png")]).map((i) => i.id), ["copy", "rename", "trash"]);
});

test("several files: Copy and Move to Trash only, no Rename", async () => {
  const { entryMenu } = await loaded;
  assert.deepEqual(entryMenu([file("a.png"), file("b.png")]).map((i) => i.id), ["copy", "trash"]);
});

test("single folder: Copy Path, Rename, Open in Terminal, Move to Trash", async () => {
  const { entryMenu } = await loaded;
  assert.deepEqual(entryMenu([folder("src")]).map((i) => i.id), ["copy-path", "rename", "terminal", "trash"]);
});

test("mixed or several folders: Copy Path and Move to Trash, no Rename or Terminal", async () => {
  const { entryMenu } = await loaded;
  assert.deepEqual(entryMenu([folder("a"), file("b.txt")]).map((i) => i.id), ["copy-path", "trash"]);
  assert.deepEqual(entryMenu([folder("a"), folder("b")]).map((i) => i.id), ["copy-path", "trash"]);
});

test("search results offer no Rename and no Paste", async () => {
  const { entryMenu, emptyMenu } = await loaded;
  assert.deepEqual(entryMenu([file("a.png")], { searching: true }).map((i) => i.id), ["copy", "trash"]);
  assert.deepEqual(entryMenu([folder("src")], { searching: true }).map((i) => i.id), ["copy-path", "terminal", "trash"]);
  assert.deepEqual(emptyMenu({ searching: true }).map((i) => i.id), ["terminal"]);
});

test("copy plan is text when any folder is selected, files otherwise", async () => {
  const { copyPlan } = await loaded;
  assert.deepEqual(copyPlan([file("a.png")]), { kind: "files", paths: ["/d/a.png"] });
  assert.deepEqual(copyPlan([folder("a"), file("b")]), { kind: "text", paths: ["/d/a", "/d/b"] });
});

test("validateName rejects empty, dot names, slashes and clashes; accepts a free name", async () => {
  const { validateName } = await loaded;
  const siblings = ["a.txt", "Notes", "b.txt"];
  assert.equal(validateName("  ", "a.txt", siblings).ok, false);
  assert.equal(validateName(".", "a.txt", siblings).ok, false);
  assert.equal(validateName("..", "a.txt", siblings).ok, false);
  assert.equal(validateName("x/y", "a.txt", siblings).ok, false);
  assert.equal(validateName("line\nbreak", "a.txt", siblings).ok, false);
  assert.equal(validateName("tab\tname", "a.txt", siblings).ok, false);
  assert.equal(validateName("b.txt", "a.txt", siblings).ok, false);
  assert.equal(validateName("notes", "a.txt", siblings).ok, false, "clash is case-insensitive");
  assert.deepEqual(validateName(" c.txt ", "a.txt", siblings), { ok: true, name: "c.txt" });
});

test("validateName allows keeping the same name", async () => {
  const { validateName } = await loaded;
  assert.deepEqual(validateName("a.txt", "a.txt", ["a.txt"]), { ok: true, name: "a.txt" });
});

test("uniqueName adds _copy before the extension, then _copy2", async () => {
  const { uniqueName } = await loaded;
  assert.equal(uniqueName("a.png", new Set()), "a.png");
  assert.equal(uniqueName("a.png", new Set(["a.png"])), "a_copy.png");
  assert.equal(uniqueName("a.png", new Set(["a.png", "a_copy.png"])), "a_copy2.png");
  assert.equal(uniqueName("Folder", new Set(["folder"])), "Folder_copy");
  assert.equal(uniqueName(".env", new Set([".env"])), ".env_copy");
});

test("pastePlan names each copy so nothing is replaced, including repeats within one paste", async () => {
  const { pastePlan } = await loaded;
  const { plan, skipped } = pastePlan(["/x/a.png", "/y/a.png", "/x/b.txt"], "/d", ["a.png"]);
  assert.deepEqual(plan.map((p) => [p.src, p.dst]), [
    ["/x/a.png", "/d/a_copy.png"],
    ["/y/a.png", "/d/a_copy2.png"],
    ["/x/b.txt", "/d/b.txt"],
  ]);
  assert.deepEqual(skipped, []);
});

test("pastePlan refuses a folder pasted into itself or a subfolder", async () => {
  const { pastePlan } = await loaded;
  const { plan, skipped } = pastePlan(["/d/src", "/d/src/inner", "/d"], "/d/src/inner", []);
  assert.deepEqual(plan, []);
  assert.deepEqual(skipped, ["/d/src", "/d/src/inner", "/d"]);
});

test("pastePlan refuses sources whose basename is not a plain name", async () => {
  const { pastePlan, isSafeBasename } = await loaded;
  const { plan, skipped } = pastePlan(["/", "/x/", "/x/..", "/x/.", "/x/bad\nname"], "/d", []);
  assert.deepEqual(plan, []);
  assert.deepEqual(skipped, ["/", "/x/", "/x/..", "/x/.", "/x/bad\nname"]);
  assert.equal(isSafeBasename("ok.txt"), true);
  assert.equal(isSafeBasename(".env"), true);
});

test("pastePlan skips relative paths", async () => {
  const { pastePlan } = await loaded;
  const { plan, skipped } = pastePlan(["rel.txt"], "/d", []);
  assert.deepEqual(plan, []);
  assert.deepEqual(skipped, ["rel.txt"]);
});

test("rename and copy use argv arrays with no-clobber flags", async () => {
  const { renameArgs, copyArgs } = await loaded;
  assert.deepEqual(renameArgs("/d", "a.txt", "b.txt"), ["-n", "/d/a.txt", "/d/b.txt"]);
  assert.deepEqual(copyArgs("/x/src", "/d/src_copy"), ["-R", "-n", "/x/src", "/d/src_copy"]);
});
