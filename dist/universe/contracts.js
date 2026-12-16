// Contracts are for plain JSON records; never coerce strings, holes or nulls.
export const record = value => !!value && typeof value === 'object' &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));
export const fields = (value, names) => record(value) &&
  Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
export const bounded = (items, limit) => Array.isArray(items) && items.length <= limit &&
  Object.keys(items).length === items.length && !Array.from(items).includes(undefined);
export const uint = (n, max = 0xffffffff) => Number.isInteger(n) && n >= 0 && n <= max;
export const token = s => typeof s === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/.test(s);
export function freeze(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
