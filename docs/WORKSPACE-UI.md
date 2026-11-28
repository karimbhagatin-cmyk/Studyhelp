# Workspace Browser Prototype

## Entry point

The first browser UI is served from the repository root:

- `index.html`
- `src/workspace/workspace-app.js`
- `src/workspace/workspace.css`

It uses native browser modules and the existing shared engine. No UI framework or runtime dependency has been introduced.

## Included in this prototype

- Switch between the Studyhelp and Tradeforge component catalogues.
- Search and filter the active application's component library.
- Add independently configured component instances to a blank workspace.
- Select a window and edit its title and schema-defined properties.
- Move windows by dragging the title bar and resize from the lower-right handle.
- Collapse, expand, minimise, restore, maximise and close windows.
- Tile or cascade visible windows.
- Save and restore a layout in browser local storage, separately for each application.
- Keep the two applications' in-memory workspaces separate while switching between them.
- Responsive layout that moves the component library above the desktop on narrow screens.

## Deliberate limits of this stage

This is a structural and interaction prototype, not a finished product UI:

- Component bodies are labelled placeholders; learning workflows, charts, option-chain tables, trading data and APIs are not connected.
- Tab grouping, duplicate-window controls, docking previews, snap zones, slide-out panels and property-level link propagation are not yet exposed in the UI.
- Layout persistence is local to the browser on the current device. There is no account sync or server-side profile storage.
- Keyboard interaction and accessibility need a dedicated pass.
- The interface has not yet been validated across target browsers and mobile devices.

The shared engine and app-specific registries remain separate. New domain functionality should be implemented in the appropriate application's component directory, not by adding Studyhelp or Tradeforge logic to the workspace engine.
