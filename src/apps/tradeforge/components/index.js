import { ComponentRegistry } from "../../../components/ComponentRegistry.js";

export const tradeforgeComponents = new ComponentRegistry({
  appId: "tradeforge",
  definitions: [
    {
      type: "TradeforgeOptionChain", title: "Option chain", category: "market",
      description: "An independently configurable index option chain.",
      minWidth: 440, minHeight: 260, defaultWidth: 760, defaultHeight: 520,
      properties: {
        instrument: { type: "string", required: true, enum: ["NIFTY", "SENSEX"] },
        expiry: { type: "string", required: true },
        strikeRange: { type: "integer", min: 1, max: 100 },
        showCalls: { type: "boolean" },
        showPuts: { type: "boolean" },
        refreshSeconds: { type: "number", min: 1, max: 60 },
      },
      defaultProperties: {
        instrument: "NIFTY", expiry: "nearest", strikeRange: 10,
        showCalls: true, showPuts: true, refreshSeconds: 3,
      },
      tags: ["options", "chain", "calls", "puts"],
    },
    {
      type: "TradeforgeChart", title: "Market chart", category: "market",
      description: "Price chart with independently selected instrument and timeframe.",
      minWidth: 360, minHeight: 240, defaultWidth: 680, defaultHeight: 420,
      properties: {
        instrument: { type: "string", required: true },
        timeframe: { type: "string", enum: ["1m", "3m", "5m", "15m", "1h", "1d"] },
        indicators: { type: "array" },
      },
      defaultProperties: { instrument: "NIFTY", timeframe: "1m", indicators: [] },
      tags: ["chart", "price", "candles"],
    },
    {
      type: "TradeforgeMarketMetrics", title: "Market metrics", category: "analysis",
      description: "PCR, open interest and Max Pain metrics for a selected instrument.",
      minWidth: 300, minHeight: 200, defaultWidth: 440, defaultHeight: 320,
      properties: {
        instrument: { type: "string", required: true, enum: ["NIFTY", "SENSEX"] },
        metricSet: { type: "array" },
      },
      defaultProperties: { instrument: "NIFTY", metricSet: ["PCR", "OI", "MAX_PAIN"] },
      tags: ["pcr", "open interest", "max pain", "analysis"],
    },
    {
      type: "TradeforgePositions", title: "Positions", category: "trading",
      description: "Current open positions and their mark-to-market status.",
      minWidth: 360, minHeight: 200, defaultWidth: 560, defaultHeight: 300,
      properties: {
        showClosed: { type: "boolean" },
        sortBy: { type: "string", enum: ["symbol", "pnl", "quantity"] },
      },
      defaultProperties: { showClosed: false, sortBy: "pnl" },
      tags: ["positions", "portfolio", "pnl"],
    },
    {
      type: "TradeforgeOrderBook", title: "Order book", category: "trading",
      description: "Orders and execution status.",
      minWidth: 360, minHeight: 200, defaultWidth: 560, defaultHeight: 300,
      properties: {
        showCompleted: { type: "boolean" },
        refreshSeconds: { type: "number", min: 1, max: 60 },
      },
      defaultProperties: { showCompleted: true, refreshSeconds: 3 },
      tags: ["orders", "execution"],
    },
  ],
});

export const createTradeforgeComponent = (type, overrides) => tradeforgeComponents.create(type, overrides);
