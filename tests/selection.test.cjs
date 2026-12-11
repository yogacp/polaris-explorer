const { test } = require("node:test");
const assert = require("node:assert/strict");

const loaded = import("../selection.js");
const order = ["/r/a", "/r/b", "/r/c", "/r/d", "/r/e"];
const none = { shift: false, primary: false };

test("click selects one row and sets anchor and cursor", async () => {
  const { pick, emptySelection } = await loaded;
  const s = pick(emptySelection(), order, "/r/b", none);
  assert.deepEqual(s, { selected: ["/r/b"], anchor: "/r/b", cursor: "/r/b" });
});

test("primary click toggles a row on and off, keeping display order", async () => {
  const { pick, emptySelection } = await loaded;
  let s = pick(emptySelection(), order, "/r/d", none);
  s = pick(s, order, "/r/b", { primary: true });
  assert.deepEqual(s.selected, ["/r/b", "/r/d"]);
  s = pick(s, order, "/r/d", { primary: true });
  assert.deepEqual(s.selected, ["/r/b"]);
});

test("shift click selects the inclusive range from the anchor, both directions", async () => {
  const { pick, emptySelection } = await loaded;
  let s = pick(emptySelection(), order, "/r/b", none);
  s = pick(s, order, "/r/d", { shift: true });
  assert.deepEqual(s.selected, ["/r/b", "/r/c", "/r/d"]);
  assert.equal(s.anchor, "/r/b");
  s = pick(s, order, "/r/a", { shift: true });
  assert.deepEqual(s.selected, ["/r/a", "/r/b"]);
});

test("shift click without an anchor behaves as a plain click", async () => {
  const { pick, emptySelection } = await loaded;
  const s = pick(emptySelection(), order, "/r/c", { shift: true });
  assert.deepEqual(s.selected, ["/r/c"]);
});

test("select all selects every visible row", async () => {
  const { selectAll, emptySelection } = await loaded;
  assert.deepEqual(selectAll(order).selected, order);
  assert.deepEqual(selectAll([]), emptySelection());
});

test("drag set is the whole selection when the row is selected, else the row alone", async () => {
  const { pick, emptySelection, dragSet } = await loaded;
  let s = pick(emptySelection(), order, "/r/a", none);
  s = pick(s, order, "/r/c", { primary: true });
  assert.deepEqual(dragSet(s, "/r/c"), ["/r/a", "/r/c"]);
  assert.deepEqual(dragSet(s, "/r/e"), ["/r/e"]);
});

test("arrow moves select one row and shift extends the range from the anchor", async () => {
  const { move, pick, emptySelection } = await loaded;
  let s = pick(emptySelection(), order, "/r/b", none);
  s = move(s, order, 1, false);
  assert.deepEqual(s, { selected: ["/r/c"], anchor: "/r/c", cursor: "/r/c" });
  s = move(s, order, -1, true);
  assert.deepEqual(s.selected, ["/r/b", "/r/c"]);
  assert.equal(s.anchor, "/r/c");
});

test("arrows clamp at the ends and start from an edge when there is no cursor", async () => {
  const { move, emptySelection } = await loaded;
  assert.equal(move(emptySelection(), order, -1).cursor, "/r/e");
  assert.equal(move(emptySelection(), order, 1).cursor, "/r/a");
  assert.equal(move({ selected: ["/r/e"], anchor: "/r/e", cursor: "/r/e" }, order, 1).cursor, "/r/e");
});

test("prune drops rows that are no longer visible", async () => {
  const { prune } = await loaded;
  const s = prune({ selected: ["/r/a", "/r/gone"], anchor: "/r/gone", cursor: "/r/a" }, order);
  assert.deepEqual(s, { selected: ["/r/a"], anchor: null, cursor: "/r/a" });
});

test("primary modifier is Cmd on macOS and Ctrl elsewhere", async () => {
  const { primaryDown } = await loaded;
  assert.equal(primaryDown({ platform: true, control: false }, true), true);
  assert.equal(primaryDown({ platform: false, control: true }, true), false);
  assert.equal(primaryDown({ platform: false, control: true }, false), true);
  assert.equal(primaryDown({ platform: true, control: false }, false), false);
});
