const { test } = require("node:test");
const assert = require("node:assert/strict");

const loaded = import("../list.js");

const f = (path, type = "Regular File", size = 1, mtime = 1) => ({ path, type, size, mtime });

// A fake filesystem: find prints NUL-separated paths, stat prints one line per path it is given.
function fsWith(files) {
  const calls = [];
  return {
    calls,
    run: async (command, args) => {
      calls.push({ command, args });
      if (command === "find") return { code: 0, stdout: files.map((x) => x.path).join("\0"), stderr: "" };
      if (command === "stat") {
        const lines = [];
        for (const p of args.slice(2)) {
          const x = files.find((y) => y.path === p);
          if (!x) return { code: 1, stdout: "", stderr: `stat: ${p}: No such file or directory` };
          lines.push([x.type, x.mtime, x.size].join("\t"));
        }
        return { code: 0, stdout: lines.join("\n") + "\n", stderr: "" };
      }
      throw new Error(`unexpected command ${command}`);
    },
  };
}

test("names with tabs, spaces and newlines are listed exactly, with no phantom rows", async () => {
  const { listDir } = await loaded;
  const files = [
    f("/d/a\tb c.txt", "Regular File", 12, 1700000000),
    f("/d/Inv\noices.txt"),
    f("/d/x\nDirectory\t1\t0\tfake"),
  ];
  const r = await listDir(fsWith(files), "/d");
  assert.equal(r.ok, true);
  assert.deepEqual(r.entries.map((e) => e.name).sort(), ["Inv\noices.txt", "a\tb c.txt", "x\nDirectory\t1\t0\tfake"].sort());
  assert.equal(r.entries.some((e) => e.name === "fake"), false);
  assert.deepEqual(r.entries.find((e) => e.name === "a\tb c.txt"), {
    name: "a\tb c.txt",
    path: "/d/a\tb c.txt",
    isDir: false,
    isLink: false,
    size: 12,
    mtime: 1700000000,
  });
  assert.equal(r.truncated, false);
});

test("runs find with NUL-separated output and stat with argv only", async () => {
  const { listDir } = await loaded;
  const io = fsWith([f("/d/a.txt")]);
  await listDir(io, "/d");
  assert.deepEqual(io.calls[0], {
    command: "find",
    args: ["/d", "-mindepth", "1", "-maxdepth", "1", "-print0"],
  });
  assert.deepEqual(io.calls[1], { command: "stat", args: ["-f", "%HT\t%m\t%z", "/d/a.txt"] });
});

test("folders come first, then names case-insensitively", async () => {
  const { listDir } = await loaded;
  const files = [
    f("/d/b.txt"),
    f("/d/Zeta", "Directory", 0),
    f("/d/alpha", "Directory", 0),
    f("/d/A.txt"),
  ];
  const r = await listDir(fsWith(files), "/d");
  assert.deepEqual(r.entries.map((e) => e.name), ["alpha", "Zeta", "A.txt", "b.txt"]);
});

test("hidden names are dropped unless showHidden is set", async () => {
  const { listDir } = await loaded;
  const files = [f("/d/.env"), f("/d/app.js")];
  const hidden = await listDir(fsWith(files), "/d");
  assert.deepEqual(hidden.entries.map((e) => e.name), ["app.js"]);
  const shown = await listDir(fsWith(files), "/d", { showHidden: true });
  assert.deepEqual(shown.entries.map((e) => e.name), [".env", "app.js"]);
});

test("the list is capped at 2000 entries and flags truncated", async () => {
  const { listDir } = await loaded;
  const many = Array.from({ length: 2001 }, (_, i) => f(`/d/f${String(i).padStart(4, "0")}`));
  const capped = await listDir(fsWith(many), "/d");
  assert.equal(capped.entries.length, 2000);
  assert.equal(capped.truncated, true);

  const exact = await listDir(fsWith(many.slice(0, 2000)), "/d");
  assert.equal(exact.entries.length, 2000);
  assert.equal(exact.truncated, false);
});

test("symlinks are kept, marked as links, and never folders", async () => {
  const { listDir } = await loaded;
  const r = await listDir(fsWith([f("/d/out", "Symbolic Link", 9, 5)]), "/d");
  assert.equal(r.entries[0].isLink, true);
  assert.equal(r.entries[0].isDir, false);
});

test("find output outside the directory or nested deeper is ignored", async () => {
  const { listDir } = await loaded;
  const files = [f("/other/x"), f("/d2/x"), f("/d/sub/deep"), f("/d/ok")];
  const r = await listDir(fsWith(files), "/d");
  assert.deepEqual(r.entries.map((e) => e.name), ["ok"]);
});

test("a stat line count that does not match the names is refused", async () => {
  const { listDir } = await loaded;
  const io = {
    run: async (command) => (command === "find"
      ? { code: 0, stdout: "/d/a\0/d/b", stderr: "" }
      : { code: 0, stdout: "Regular File\t1\t1\n", stderr: "" }),
  };
  assert.deepEqual(await listDir(io, "/d"), { ok: false, reason: "unexpected stat output" });
});

test("a file that vanishes between find and stat fails the listing with stat's message", async () => {
  const { listDir } = await loaded;
  const io = fsWith([f("/d/a")]);
  const original = io.run;
  io.run = async (command, args) => (command === "stat" ? { code: 1, stdout: "", stderr: "stat: /d/a: No such file or directory" } : original(command, args));
  assert.deepEqual(await listDir(io, "/d"), { ok: false, reason: "stat: /d/a: No such file or directory" });
});

test("a non-zero find exit returns the first stderr line, capped at 120 characters", async () => {
  const { listDir } = await loaded;
  const run = (stderr) => ({ run: async () => ({ code: 1, stdout: "", stderr }) });
  assert.deepEqual(await listDir(run("find: /d: No such file or directory\nsecond line"), "/d"), {
    ok: false,
    reason: "find: /d: No such file or directory",
  });
  const long = await listDir(run("x".repeat(300)), "/d");
  assert.equal(long.ok, false);
  assert.equal(long.reason.length, 120);
});

test("a rejected io call returns the timeout reason", async () => {
  const { listDir } = await loaded;
  assert.deepEqual(await listDir({ run: async () => { throw new Error("boom"); } }, "/d"), {
    ok: false,
    reason: "timed out or failed",
  });
});

test("a relative, empty, newline or NUL directory is rejected before io runs", async () => {
  const { listDir } = await loaded;
  for (const dir of ["", "d", "relative/path", "/d\nx", "/d\0x", "/d\rx"]) {
    const io = fsWith([]);
    const r = await listDir(io, dir);
    assert.equal(r.ok, false, JSON.stringify(dir));
    assert.equal(io.calls.length, 0, JSON.stringify(dir));
  }
});

test("insideRoot accepts the root and its children only", async () => {
  const { insideRoot } = await loaded;
  assert.equal(insideRoot("/root", "/root"), true);
  assert.equal(insideRoot("/root", "/root/a/b"), true);
  assert.equal(insideRoot("/root", "/rootx"), false);
  assert.equal(insideRoot("/root", "/other"), false);
  assert.equal(insideRoot("/root", "root/a"), false);
});

test("insideRoot rejects traversal segments", async () => {
  const { insideRoot } = await loaded;
  assert.equal(insideRoot("/root", "/root/../etc"), false);
  assert.equal(insideRoot("/root", "/root/.."), false);
  assert.equal(insideRoot("/root", "/../etc"), false);
  assert.equal(insideRoot("/", "/a/../b"), false);
});

test("parentOf climbs all the way to / and stops there", async () => {
  const { parentOf } = await loaded;
  assert.equal(parentOf("/root/a/b"), "/root/a");
  assert.equal(parentOf("/root"), "/");
  assert.equal(parentOf("/elsewhere"), "/");
  assert.equal(parentOf("/"), null);
  assert.equal(parentOf("/root/../x"), null);
  assert.equal(parentOf("relative/dir"), null);
  assert.equal(parentOf("/root/a/"), "/root");
  assert.equal(parentOf("//"), "/");
});

test("isSafePath accepts absolute paths and refuses traversal, relative and control-character paths", async () => {
  const { isSafePath } = await loaded;
  assert.equal(isSafePath("/"), true);
  assert.equal(isSafePath("/Users/me/Desktop"), true);
  assert.equal(isSafePath("/Users/me/../etc"), false);
  assert.equal(isSafePath("relative"), false);
  assert.equal(isSafePath("/a\nb"), false);
  assert.equal(isSafePath(null), false);
});

test("crumbs run from the root to the directory", async () => {
  const { crumbs } = await loaded;
  assert.deepEqual(crumbs("/Users/me/proj", "/Users/me/proj/src/ui"), [
    { label: "proj", path: "/Users/me/proj" },
    { label: "src", path: "/Users/me/proj/src" },
    { label: "ui", path: "/Users/me/proj/src/ui" },
  ]);
  assert.deepEqual(crumbs("/", "/a/b"), [
    { label: "/", path: "/" },
    { label: "a", path: "/a" },
    { label: "b", path: "/a/b" },
  ]);
  assert.deepEqual(crumbs("/", "/"), [{ label: "/", path: "/" }]);
  assert.deepEqual(crumbs("/root", "/etc"), [
    { label: "/", path: "/" },
    { label: "etc", path: "/etc" },
  ]);
  assert.deepEqual(crumbs("/Users/me/proj", "/Users/me"), [
    { label: "/", path: "/" },
    { label: "Users", path: "/Users" },
    { label: "me", path: "/Users/me" },
  ]);
  assert.deepEqual(crumbs("/root", "/root/../etc"), []);
});

test("crumbs ignore a trailing slash on the root and on the directory", async () => {
  const { crumbs } = await loaded;
  assert.deepEqual(crumbs("/root/", "/root/a/"), [
    { label: "root", path: "/root" },
    { label: "a", path: "/root/a" },
  ]);
});

function searchIo(paths, { code = 0, stderr = "", files } = {}) {
  const calls = [];
  const known = files ?? paths.map((p) => f(p));
  return {
    calls,
    run: async (command, args) => {
      calls.push({ command, args });
      if (command === "find") return { code, stdout: paths.join("\0"), stderr };
      if (command === "stat") {
        const lines = [];
        for (const p of args.slice(2)) {
          const x = known.find((y) => y.path === p);
          if (!x) return { code: 1, stdout: "", stderr: `stat: ${p}: No such file or directory` };
          lines.push([x.type, x.mtime, x.size].join("\t"));
        }
        return { code: 0, stdout: lines.join("\n") + "\n", stderr: "" };
      }
      throw new Error(`unexpected command ${command}`);
    },
  };
}

test("search runs find recursively with depth limit, skips Library, node_modules, .git and hidden paths", async () => {
  const { searchNames } = await loaded;
  const io = searchIo([]);
  await searchNames(io, "/d", "x");
  const args = io.calls[0].args;
  assert.equal(args[0], "/d");
  assert.deepEqual(args.slice(1, 5), ["-mindepth", "1", "-maxdepth", "6"]);
  assert.ok(args.includes("Library") && args.includes("node_modules") && args.includes(".git") && args.includes(".*"));
  assert.deepEqual(args.slice(-3), ["-prune", "-o", "-print0"]);
});

test("search matches names case-insensitively, anywhere below the folder, with a relative parent", async () => {
  const { searchNames } = await loaded;
  const paths = ["/d/care-oip-monitoring", "/d/CARE", "/d/CARE/Care-OIP-Monitoring", "/d/CARE/Care-OIP-Monitoring/readme.md", "/d/other.txt"];
  const r = await searchNames(searchIo(paths), "/d", "care-oip");
  assert.equal(r.ok, true);
  assert.deepEqual(r.entries.map((e) => [e.name, e.rel]), [
    ["care-oip-monitoring", ""],
    ["Care-OIP-Monitoring", "CARE"],
  ]);
});

test("search keeps hidden names only when showHidden is set", async () => {
  const { searchNames } = await loaded;
  const paths = ["/d/.env-notes", "/d/env.txt"];
  const hidden = await searchNames(searchIo(paths), "/d", "env");
  assert.deepEqual(hidden.entries.map((e) => e.name), ["env.txt"]);
  const shown = await searchNames(searchIo(paths), "/d", "env", { showHidden: true });
  assert.deepEqual(shown.entries.map((e) => e.name), [".env-notes", "env.txt"]);
});

test("search keeps partial results when find reports unreadable folders with exit 1", async () => {
  const { searchNames } = await loaded;
  const r = await searchNames(searchIo(["/d/ok.txt"], { code: 1, stderr: "find: /d/private: Permission denied" }), "/d", "ok");
  assert.equal(r.ok, true);
  assert.deepEqual(r.entries.map((e) => e.name), ["ok.txt"]);
});

test("search fails when find fails without output", async () => {
  const { searchNames } = await loaded;
  const r = await searchNames(searchIo([], { code: 2, stderr: "find: /d: No such file or directory" }), "/d", "x");
  assert.deepEqual(r, { ok: false, reason: "find: /d: No such file or directory" });
});

test("search caps results at 500 and flags truncated", async () => {
  const { searchNames } = await loaded;
  const paths = Array.from({ length: 501 }, (_, i) => `/d/hit${i}`);
  const r = await searchNames(searchIo(paths), "/d", "hit");
  assert.equal(r.entries.length, 500);
  assert.equal(r.truncated, true);
});

test("an empty or blank query runs nothing and returns no matches", async () => {
  const { searchNames } = await loaded;
  const io = searchIo(["/d/a"]);
  assert.deepEqual(await searchNames(io, "/d", "   "), { ok: true, entries: [], truncated: false });
  assert.equal(io.calls.length, 0);
});

test("search refuses an unsafe directory and reports a timeout", async () => {
  const { searchNames } = await loaded;
  const io = searchIo(["/d/a"]);
  assert.equal((await searchNames(io, "/d/../x", "a")).ok, false);
  assert.equal(io.calls.length, 0);
  const slow = { run: async () => { throw new Error("timeout"); } };
  assert.deepEqual(await searchNames(slow, "/d", "a"), { ok: false, reason: "search timed out or failed" });
});
