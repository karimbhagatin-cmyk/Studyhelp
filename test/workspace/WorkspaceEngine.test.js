import test from "node:test";
import assert from "node:assert/strict";
import { WorkspaceEngine } from "../../src/workspace/WorkspaceEngine.js";

const makeEngine = (appId = "studyhelp") => new WorkspaceEngine({
  appId, viewport: { width: 1200, height: 800 }, idFactory: (() => { let n = 0; return () => `w${++n}`; })(),
});

test("supports collapse, expand, minimize and restore", () => {
  const engine = makeEngine();
  const win = engine.add({ type: "QuestionPanel" });
  engine.collapse(win.id);
  assert.equal(engine.snapshot().windows[0].state, "collapsed");
  engine.expand(win.id);
  assert.equal(engine.snapshot().windows[0].state, "open");
  engine.minimize(win.id);
  assert.equal(engine.snapshot().windows[0].state, "minimized");
  engine.restore(win.id);
  assert.equal(engine.snapshot().windows[0].state, "open");
});

test("maximizes and restores geometry; enforces resize minimums", () => {
  const engine = makeEngine();
  const win = engine.add({ type: "Chart" }, { x: 10, y: 20, width: 500, height: 300 });
  engine.maximize(win.id);
  assert.deepEqual(engine.snapshot().windows[0].geometry, { x: 0, y: 0, width: 1200, height: 800 });
  engine.unmaximize(win.id);
  assert.deepEqual(engine.snapshot().windows[0].geometry, { x: 10, y: 20, width: 500, height: 300 });
  engine.resize(win.id, 10, 10);
  assert.equal(engine.snapshot().windows[0].geometry.width, 240);
});

test("duplicates independent component instances and properties", () => {
  const engine = makeEngine("tradeforge");
  const first = engine.add({ type: "OptionChain", defaultProperties: { instrument: "NIFTY" } });
  const second = engine.duplicate(first.id);
  engine.updateProperties(second.id, { instrument: "SENSEX" });
  assert.equal(engine.snapshot().windows[0].properties.instrument, "NIFTY");
  assert.equal(engine.snapshot().windows[1].properties.instrument, "SENSEX");
});

test("groups windows as tabs and removes closed windows from groups", () => {
  const engine = makeEngine();
  const a = engine.add({ type: "Question" });
  const b = engine.add({ type: "Hints" });
  const group = engine.group([a.id, b.id], { title: "Study tabs" });
  engine.activateTab(group.id, b.id);
  assert.equal(engine.snapshot().groups[0].activeWindowId, b.id);
  engine.close(a.id);
  assert.equal(engine.snapshot().windows.length, 1);
  assert.equal(engine.snapshot().windows[0].groupId, null);
});

test("tiles, cascades and persists layouts per application", () => {
  const engine = makeEngine();
  const a = engine.add({ type: "Question" });
  const b = engine.add({ type: "Tutor" });
  engine.tile([a.id, b.id], 2);
  assert.equal(engine.snapshot().windows[1].geometry.x, 600);
  engine.cascade();
  const saved = engine.saveLayout();
  const restored = makeEngine();
  restored.loadLayout(saved);
  assert.deepEqual(restored.snapshot(), engine.snapshot());
  assert.throws(() => makeEngine("tradeforge").loadLayout(saved), /belongs to studyhelp/);
});
