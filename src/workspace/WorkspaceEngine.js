/**
 * Framework-agnostic workspace state engine shared by Studyhelp and Tradeforge.
 * UI frameworks render this state; this module owns window lifecycle and layout rules.
 */

const clone = (value) => JSON.parse(JSON.stringify(value));

const DEFAULTS = Object.freeze({
  minWidth: 240,
  minHeight: 140,
  defaultWidth: 480,
  defaultHeight: 320,
  cascadeOffset: 28,
  dockSize: 48,
});

export class WorkspaceEngine {
  constructor({ appId = "generic", viewport = { width: 1280, height: 800 }, defaults = {}, idFactory } = {}) {
    this.appId = appId;
    this.defaults = { ...DEFAULTS, ...defaults };
    this.viewport = { ...viewport };
    this.idFactory = idFactory || (() => `window-${++this._idCounter}`);
    this._idCounter = 0;
    this.windows = [];
    this.groups = [];
    this.activeWindowId = null;
  }

  _window(id) {
    const win = this.windows.find((item) => item.id === id);
    if (!win) throw new Error(`Unknown workspace window: ${id}`);
    return win;
  }

  _touch(win) {
    win.zIndex = Math.max(0, ...this.windows.map((item) => item.zIndex || 0)) + 1;
    this.activeWindowId = win.id;
    return win;
  }

  add(component, options = {}) {
    if (!component || !component.type) throw new TypeError("A component type is required.");
    if (component.appId && component.appId !== this.appId) {
      throw new Error(`Component belongs to ${component.appId}, not ${this.appId}.`);
    }
    const id = options.id || this.idFactory();
    if (this.windows.some((item) => item.id === id)) throw new Error(`Duplicate window id: ${id}`);
    const win = {
      id, appId: this.appId, type: component.type,
      title: options.title || component.title || component.type,
      properties: clone(options.properties || component.defaultProperties || {}),
      state: "open", stateBeforeMinimize: "open", stateBeforeCollapse: "open",
      geometry: {
        x: options.x ?? 40 + this.windows.length * 24,
        y: options.y ?? 40 + this.windows.length * 24,
        width: options.width ?? component.defaultWidth ?? this.defaults.defaultWidth,
        height: options.height ?? component.defaultHeight ?? this.defaults.defaultHeight,
      },
      minWidth: component.minWidth ?? this.defaults.minWidth,
      minHeight: component.minHeight ?? this.defaults.minHeight,
      restoreGeometry: null, zIndex: 1, groupId: null,
      linkGroup: options.linkGroup || null, pinned: Boolean(options.pinned),
    };
    this.windows.push(win);
    this._touch(win);
    return clone(win);
  }

  collapse(id) {
    const win = this._window(id);
    if (win.state === "minimized" || win.state === "closed") return clone(win);
    if (win.state !== "collapsed") win.stateBeforeCollapse = win.state;
    win.state = "collapsed";
    return clone(win);
  }

  expand(id) {
    const win = this._window(id);
    if (win.state === "collapsed") win.state = win.stateBeforeCollapse || "open";
    this._touch(win);
    return clone(win);
  }

  minimize(id) {
    const win = this._window(id);
    if (win.state !== "minimized") win.stateBeforeMinimize = win.state;
    win.state = "minimized";
    if (this.activeWindowId === id) this.activeWindowId = this._topVisible()?.id || null;
    return clone(win);
  }

  restore(id) {
    const win = this._window(id);
    if (win.state === "minimized") win.state = win.stateBeforeMinimize || "open";
    this._touch(win);
    return clone(win);
  }

  maximize(id) {
    const win = this._window(id);
    if (win.state !== "maximized") win.restoreGeometry = clone(win.geometry);
    win.state = "maximized";
    win.geometry = { x: 0, y: 0, width: this.viewport.width, height: this.viewport.height };
    this._touch(win);
    return clone(win);
  }

  unmaximize(id) {
    const win = this._window(id);
    if (win.state === "maximized") {
      win.geometry = win.restoreGeometry || win.geometry;
      win.restoreGeometry = null;
      win.state = "open";
    }
    this._touch(win);
    return clone(win);
  }

  close(id) {
    this._window(id);
    this.windows = this.windows.filter((win) => win.id !== id);
    for (const group of this.groups) group.windowIds = group.windowIds.filter((windowId) => windowId !== id);
    const retainedGroups = [];
    for (const group of this.groups) {
      if (group.windowIds.length > 1) {
        retainedGroups.push(group);
      } else {
        group.windowIds.forEach((windowId) => { this._window(windowId).groupId = null; });
      }
    }
    this.groups = retainedGroups;
    if (this.activeWindowId === id) this.activeWindowId = this._topVisible()?.id || null;
    return true;
  }

  duplicate(id, options = {}) {
    const source = this._window(id);
    return this.add({ type: source.type, title: options.title || `${source.title} copy`, defaultProperties: source.properties }, {
      ...options, properties: clone(source.properties), linkGroup: options.linkGroup ?? source.linkGroup,
      x: source.geometry.x + this.defaults.cascadeOffset,
      y: source.geometry.y + this.defaults.cascadeOffset,
      width: source.geometry.width, height: source.geometry.height,
    });
  }

  move(id, x, y) {
    const win = this._window(id);
    if (win.state === "maximized") this.unmaximize(id);
    win.geometry.x = Number(x);
    win.geometry.y = Number(y);
    this._touch(win);
    return clone(win);
  }

  resize(id, width, height) {
    const win = this._window(id);
    if (win.state === "maximized") this.unmaximize(id);
    win.geometry.width = Math.max(win.minWidth ?? this.defaults.minWidth, Number(width));
    win.geometry.height = Math.max(win.minHeight ?? this.defaults.minHeight, Number(height));
    this._touch(win);
    return clone(win);
  }

  updateProperties(id, patch) {
    const win = this._window(id);
    win.properties = { ...win.properties, ...clone(patch) };
    return clone(win);
  }

  rename(id, title) {
    const win = this._window(id);
    win.title = String(title);
    return clone(win);
  }

  setLinkGroup(id, linkGroup) {
    const win = this._window(id);
    win.linkGroup = linkGroup || null;
    return clone(win);
  }

  group(windowIds, { id = this.idFactory(), title = "Window group", activeWindowId = windowIds[0] } = {}) {
    const uniqueIds = [...new Set(windowIds)];
    if (uniqueIds.length < 2) throw new Error("A tab group needs at least two windows.");
    uniqueIds.forEach((windowId) => this._window(windowId));
    this.ungroup(uniqueIds[0]);
    const group = { id, title, windowIds: uniqueIds, activeWindowId };
    this.groups.push(group);
    uniqueIds.forEach((windowId) => { this._window(windowId).groupId = id; });
    this.activateTab(id, activeWindowId);
    return clone(group);
  }

  activateTab(groupId, windowId) {
    const group = this.groups.find((item) => item.id === groupId);
    if (!group || !group.windowIds.includes(windowId)) throw new Error("Window is not a member of this tab group.");
    group.activeWindowId = windowId;
    const win = this._window(windowId);
    if (win.state === "minimized" || win.state === "collapsed") win.state = "open";
    this._touch(win);
    return clone(group);
  }

  ungroup(windowId) {
    const win = this._window(windowId);
    if (!win.groupId) return false;
    const group = this.groups.find((item) => item.id === win.groupId);
    if (group) {
      group.windowIds = group.windowIds.filter((id) => id !== windowId);
      if (group.windowIds.length < 2) {
        group.windowIds.forEach((id) => { this._window(id).groupId = null; });
        this.groups = this.groups.filter((item) => item.id !== group.id);
      }
    }
    win.groupId = null;
    return true;
  }

  tile(windowIds = this.windows.filter((w) => w.state !== "minimized").map((w) => w.id), columns) {
    const targets = windowIds.map((id) => this._window(id)).filter((w) => w.state !== "minimized");
    if (!targets.length) return [];
    const cols = Math.max(1, Math.min(columns || Math.ceil(Math.sqrt(targets.length)), targets.length));
    const rows = Math.ceil(targets.length / cols);
    const cellW = this.viewport.width / cols;
    const cellH = this.viewport.height / rows;
    targets.forEach((win, index) => {
      const col = index % cols, row = Math.floor(index / cols);
      win.state = "open";
      win.geometry = { x: col * cellW, y: row * cellH, width: cellW, height: cellH };
      this._touch(win);
    });
    return clone(targets);
  }

  cascade(windowIds = this.windows.filter((w) => w.state !== "minimized").map((w) => w.id)) {
    const targets = windowIds.map((id) => this._window(id)).filter((w) => w.state !== "minimized");
    targets.forEach((win, index) => {
      win.state = "open";
      win.geometry = {
        x: 24 + index * this.defaults.cascadeOffset,
        y: 24 + index * this.defaults.cascadeOffset,
        width: Math.min(this.defaults.defaultWidth, this.viewport.width - 48),
        height: Math.min(this.defaults.defaultHeight, this.viewport.height - 48),
      };
      this._touch(win);
    });
    return clone(targets);
  }

  setViewport(width, height) {
    this.viewport = { width: Math.max(1, Number(width)), height: Math.max(1, Number(height)) };
    this.windows.filter((w) => w.state === "maximized").forEach((w) => {
      w.geometry = { x: 0, y: 0, width: this.viewport.width, height: this.viewport.height };
    });
    return clone(this.viewport);
  }

  fitToScreen({ mode = "tile" } = {}) {
    return mode === "cascade" ? this.cascade() : this.tile();
  }

  minimizeAll(exceptId = null) {
    this.windows.filter((w) => w.id !== exceptId && w.state !== "minimized").forEach((w) => this.minimize(w.id));
    return this.snapshot();
  }

  restoreAll() {
    this.windows.filter((w) => w.state === "minimized").forEach((w) => this.restore(w.id));
    return this.snapshot();
  }

  _topVisible() {
    return [...this.windows].filter((w) => w.state !== "minimized").sort((a, b) => b.zIndex - a.zIndex)[0] || null;
  }

  snapshot() {
    return clone({ appId: this.appId, viewport: this.viewport, windows: this.windows, groups: this.groups, activeWindowId: this.activeWindowId });
  }

  saveLayout() {
    return { schemaVersion: 1, ...this.snapshot() };
  }

  loadLayout(layout) {
    if (!layout || layout.schemaVersion !== 1 || !Array.isArray(layout.windows) || !Array.isArray(layout.groups)) {
      throw new TypeError("Unsupported or invalid workspace layout.");
    }
    if (layout.appId !== this.appId) throw new Error(`Layout belongs to ${layout.appId}, not ${this.appId}.`);
    this.viewport = clone(layout.viewport);
    this.windows = clone(layout.windows);
    this.groups = clone(layout.groups);
    this.activeWindowId = layout.activeWindowId || null;
    return this.snapshot();
  }
}

export { DEFAULTS as WORKSPACE_DEFAULTS };
