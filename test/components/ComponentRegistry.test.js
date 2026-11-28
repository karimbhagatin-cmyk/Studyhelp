import test from "node:test";
import assert from "node:assert/strict";
import { ComponentRegistry } from "../../src/components/ComponentRegistry.js";
import { studyhelpComponents, createStudyhelpComponent } from "../../src/apps/studyhelp/components/index.js";
import { tradeforgeComponents, createTradeforgeComponent } from "../../src/apps/tradeforge/components/index.js";

test("Studyhelp and Tradeforge expose separate component catalogues", () => {
  assert.equal(studyhelpComponents.appId, "studyhelp");
  assert.equal(tradeforgeComponents.appId, "tradeforge");
  assert.equal(studyhelpComponents.get("TradeforgeOptionChain"), null);
  assert.equal(tradeforgeComponents.get("LearningQuestionPanel"), null);
});

test("component creation supplies defaults and allows independent overrides", () => {
  const first = createTradeforgeComponent("TradeforgeOptionChain");
  const second = createTradeforgeComponent("TradeforgeOptionChain", {
    properties: { instrument: "SENSEX", expiry: "2026-12-03", strikeRange: 15 },
  });
  assert.equal(first.defaultProperties.instrument, "NIFTY");
  assert.equal(second.defaultProperties.instrument, "SENSEX");
  assert.equal(first.defaultProperties.strikeRange, 10);
  assert.equal(second.defaultProperties.strikeRange, 15);
});

test("component property validation rejects invalid values", () => {
  assert.throws(() => createTradeforgeComponent("TradeforgeOptionChain", {
    properties: { instrument: "BANKNIFTY" },
  }), /must be one of/);
  assert.throws(() => createStudyhelpComponent("HintPanel", {
    properties: { hintLevel: 9 },
  }), /outside its permitted range/);
  assert.throws(() => createStudyhelpComponent("NotesPanel", {
    properties: { unknownSetting: true },
  }), /Unknown properties/);
});

test("catalogue supports category and text filtering", () => {
  assert.equal(tradeforgeComponents.list({ category: "market" }).length, 3);
  assert.equal(studyhelpComponents.list({ search: "hint" }).length, 1);
});

test("definitions are validated and duplicate types are rejected", () => {
  const registry = new ComponentRegistry({ appId: "isolated-test" });
  registry.register({ type: "Panel", defaultProperties: { enabled: true }, properties: { enabled: { type: "boolean" } } });
  assert.throws(() => registry.register({ type: "Panel" }), /already registered/);
  assert.throws(() => registry.register({ type: "BadSize", minWidth: 500, defaultWidth: 200 }), /Invalid dimensions/);
});

test("mutating returned definitions cannot mutate the registry", () => {
  const item = studyhelpComponents.get("LearningQuestionPanel");
  item.defaultProperties.subject = "Changed";
  assert.equal(studyhelpComponents.get("LearningQuestionPanel").defaultProperties.subject, "General");
});
