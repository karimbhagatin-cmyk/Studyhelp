const clone = (value) => JSON.parse(JSON.stringify(value));

const TYPES = new Set(["string", "number", "boolean", "integer", "array", "object"]);

export class ComponentRegistry {
  constructor({ appId, definitions = [] } = {}) {
    if (!appId) throw new TypeError("ComponentRegistry requires an appId.");
    this.appId = appId;
    this._definitions = new Map();
    definitions.forEach((definition) => this.register(definition));
  }

  register(definition) {
    if (!definition || typeof definition.type !== "string" || !definition.type.trim()) {
      throw new TypeError("A component definition needs a non-empty type.");
    }
    if (this._definitions.has(definition.type)) {
      throw new Error(`Component already registered in ${this.appId}: ${definition.type}`);
    }
    const normalized = {
      type: definition.type,
      title: definition.title || definition.type,
      description: definition.description || "",
      category: definition.category || "general",
      minWidth: definition.minWidth ?? 280,
      minHeight: definition.minHeight ?? 180,
      defaultWidth: definition.defaultWidth ?? 480,
      defaultHeight: definition.defaultHeight ?? 320,
      properties: clone(definition.properties || {}),
      defaultProperties: clone(definition.defaultProperties || {}),
      tags: [...(definition.tags || [])],
    };
    if (normalized.minWidth < 1 || normalized.minHeight < 1 ||
        normalized.defaultWidth < normalized.minWidth || normalized.defaultHeight < normalized.minHeight) {
      throw new RangeError(`Invalid dimensions for component: ${definition.type}`);
    }
    this._validate(normalized, normalized.defaultProperties);
    this._definitions.set(normalized.type, Object.freeze(normalized));
    return this.get(normalized.type);
  }

  get(type) {
    const definition = this._definitions.get(type);
    return definition ? clone(definition) : null;
  }

  list({ category, search } = {}) {
    const term = search?.trim().toLowerCase();
    return [...this._definitions.values()]
      .filter((item) => !category || item.category === category)
      .filter((item) => !term || [item.type, item.title, item.description, ...item.tags]
        .join(" ").toLowerCase().includes(term))
      .map(clone);
  }

  create(type, overrides = {}) {
    const definition = this._definitions.get(type);
    if (!definition) throw new Error(`Unknown component for ${this.appId}: ${type}`);
    const properties = { ...clone(definition.defaultProperties), ...clone(overrides.properties || {}) };
    this._validate(definition, properties);
    return {
      appId: this.appId,
      type: definition.type,
      title: overrides.title || definition.title,
      minWidth: definition.minWidth,
      minHeight: definition.minHeight,
      defaultWidth: definition.defaultWidth,
      defaultHeight: definition.defaultHeight,
      defaultProperties: properties,
    };
  }

  validate(type, properties) {
    const definition = this._definitions.get(type);
    if (!definition) throw new Error(`Unknown component for ${this.appId}: ${type}`);
    this._validate(definition, properties);
    return true;
  }

  _validate(definition, properties) {
    for (const [name, rule] of Object.entries(definition.properties)) {
      const value = properties[name];
      if (value === undefined || value === null) {
        if (rule.required) throw new TypeError(`${definition.type} requires property: ${name}`);
        continue;
      }
      if (!TYPES.has(rule.type)) throw new TypeError(`Unsupported property type for ${name}: ${rule.type}`);
      const valid = rule.type === "integer" ? Number.isInteger(value)
        : rule.type === "array" ? Array.isArray(value)
        : rule.type === "object" ? typeof value === "object" && !Array.isArray(value)
        : typeof value === rule.type;
      if (!valid) throw new TypeError(`${definition.type}.${name} must be ${rule.type}`);
      if (typeof value === "number" && ((rule.min !== undefined && value < rule.min) ||
          (rule.max !== undefined && value > rule.max))) {
        throw new RangeError(`${definition.type}.${name} is outside its permitted range`);
      }
      if (rule.enum && !rule.enum.includes(value)) {
        throw new RangeError(`${definition.type}.${name} must be one of: ${rule.enum.join(", ")}`);
      }
    }
    const unknown = Object.keys(properties).filter((name) => !(name in definition.properties));
    if (unknown.length) throw new TypeError(`Unknown properties for ${definition.type}: ${unknown.join(", ")}`);
  }
}
