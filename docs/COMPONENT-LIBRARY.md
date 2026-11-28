# Application Component Library

## Purpose

The shared `ComponentRegistry` provides catalogue, metadata, defaults and property validation. It does not contain application business logic or UI rendering.

Each application owns a separate registry:
- Studyhelp: `src/apps/studyhelp/components/`
- Tradeforge: `src/apps/tradeforge/components/`

Component type names are application-qualified (for example, `LearningQuestionPanel` and `TradeforgeOptionChain`). A component added to one registry is not automatically available to another.

## Component definition

A definition includes:
- `type`, `title`, `description`, `category` and searchable `tags`
- minimum and default dimensions
- property schema and default property values

Supported property types: string, number, integer, boolean, array and object. Rules can specify required values, numeric minimum/maximum and enumerated values. Unknown properties are rejected to catch spelling and configuration mistakes early.

## Usage

```js
import { WorkspaceEngine } from "../../workspace/index.js";
import { createStudyhelpComponent } from "./components/index.js";

const workspace = new WorkspaceEngine({ appId: "studyhelp" });
const question = createStudyhelpComponent("LearningQuestionPanel", {
  properties: { subject: "Mathematics", topic: "Fractions" },
});
const window = workspace.add(question, {
  width: question.defaultWidth,
  height: question.defaultHeight,
});
```

## Isolation rules

1. Shared registry mechanics may be improved for all applications, with regression tests.
2. Application-specific component definitions and behaviour stay in that application's directory.
3. Do not change a shared component to satisfy one application's special requirement.
4. Prefer a new, distinctly named application component or extension.
5. Never import one application's component registry into another.
6. The workspace engine remains responsible for window lifecycle; component implementations remain responsible for their own domain behaviour.

## Current catalogue

Studyhelp: LearningQuestionPanel, TutorExplanationPanel, HintPanel, ProgressPanel, NotesPanel.

Tradeforge: TradeforgeOptionChain, TradeforgeChart, TradeforgeMarketMetrics, TradeforgePositions, TradeforgeOrderBook.

These are registered component contracts and configuration definitions. Their full interactive visual implementations and live data connections are separate implementation stages.
