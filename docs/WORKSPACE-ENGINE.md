# Shared Workspace Engine

## Purpose

The workspace engine is a reusable, application-neutral foundation first implemented in Studyhelp. Tradeforge will use the same engine so both products share familiar window behaviour and interaction conventions.

The engine manages **component instances**, not application-specific business logic. Studyhelp supplies learning components; Tradeforge supplies market and trading components. Each instance owns its properties, geometry, lifecycle state, z-order, optional tab-group membership and optional link-group identifier.

## Current implementation

- Add and duplicate independent component instances.
- Collapse / expand.
- Minimise / restore.
- Maximise / unmaximise, preserving prior geometry.
- Close.
- Move and resize, enforcing minimum dimensions.
- Update instance properties and title.
- Assign a link-group identifier.
- Group windows into tabs, activate tabs and ungroup.
- Tile and cascade.
- Respond to viewport changes.
- Minimise all except one; restore all.
- Save and restore versioned, JSON-serialisable layouts.
- Reject layouts belonging to another application.

## API

Import from `src/workspace/index.js`:

```js
import { WorkspaceEngine } from "./src/workspace/index.js";

const workspace = new WorkspaceEngine({
  appId: "studyhelp",
  viewport: { width: 1440, height: 900 },
});

const question = workspace.add({
  type: "QuestionPanel",
  defaultProperties: { subject: "Mathematics" },
});

workspace.collapse(question.id);
workspace.expand(question.id);
workspace.minimize(question.id);
workspace.restore(question.id);
workspace.maximize(question.id);
workspace.unmaximize(question.id);
workspace.move(question.id, 120, 80);
workspace.resize(question.id, 640, 420);
const layout = workspace.saveLayout();
```

## State and UI contract

A renderer should treat engine state as the source of truth:

- `open`: normal visible window.
- `collapsed`: compact title-bar representation; content is hidden.
- `minimized`: represented in the workspace dock.
- `maximized`: fills the available workspace viewport.
- Closed windows are removed from the active workspace.

The engine is framework-agnostic. Drag handles, resize handles, snap previews, docking zones, animations, keyboard accessibility and touch gestures belong in the UI adapter and must call the engine methods rather than duplicate lifecycle rules.

## Reuse and separation

- Keep this package free of React, Vue, DOM and trading/learning dependencies.
- Use distinct `appId` values and component registries per application.
- Persist layouts with the application identifier and schema version.
- Component-specific settings live in each instance's `properties`.
- Link groups are identifiers only at this stage; each application defines which properties can be synchronised and how updates propagate.
- Never place credentials, tokens or sensitive account data in workspace layouts.

## Next implementation stages

1. Add UI adapter and pointer/touch interactions.
2. Add snapping, docking zones, slide-out edge panels and proportional split resizing.
3. Add saved workspace profiles, import/export and migration between schema versions.
4. Add link-group event propagation with per-property link settings.
5. Add accessibility, responsive/mobile behaviour and integration tests.
