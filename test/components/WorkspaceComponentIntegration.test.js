import test from "node:test";
import assert from "node:assert/strict";
import { WorkspaceEngine } from "../../src/workspace/WorkspaceEngine.js";
import { createStudyhelpComponent } from "../../src/apps/studyhelp/components/index.js";
import { createTradeforgeComponent } from "../../src/apps/tradeforge/components/index.js";

test("registered components create correctly sized workspace windows", () => {
  const engine = new WorkspaceEngine({ appId: "tradeforge", viewport: { width: 1440, height: 900 } });
  const definition = createTradeforgeComponent("TradeforgeOptionChain");
  const win = engine.add(definition);
  assert.equal(win.geometry.width, 760);
  assert.equal(win.geometry.height, 520);
  engine.resize(win.id, 200, 100);
  const resized = engine.snapshot().windows[0];
  assert.equal(resized.geometry.width, 440);
  assert.equal(resized.geometry.height, 260);
});

test("workspace rejects components registered for another application", () => {
  const engine = new WorkspaceEngine({ appId: "studyhelp" });
  const tradingPanel = createTradeforgeComponent("TradeforgeOptionChain");
  assert.throws(() => engine.add(tradingPanel), /belongs to tradeforge, not studyhelp/);
  const learningPanel = createStudyhelpComponent("LearningQuestionPanel");
  assert.doesNotThrow(() => engine.add(learningPanel));
});
