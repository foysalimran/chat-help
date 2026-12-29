/**
 * Recursively collect `{ [fieldId]: default }` for every field in a fields
 * array, including nested `fields` (repeater/group), `tabs[].fields`, and
 * `accordions[].fields` — mirrors `AbstractRestController::walk_fields()` on
 * the PHP side, so "reset to defaults" reaches every field regardless of how
 * deeply it's nested (section_tab, accordion, repeater...), instead of only
 * the fields array's own top-level entries.
 */
export function collectFieldDefaults(fields = [], out = {}) {
  fields.forEach((f) => {
    if (!f || typeof f !== "object") return;
    if (f.id) out[f.id] = f.default ?? "";
    if (Array.isArray(f.fields)) collectFieldDefaults(f.fields, out);
    if (Array.isArray(f.tabs)) {
      f.tabs.forEach((t) => collectFieldDefaults(t.fields || [], out));
    }
    if (Array.isArray(f.accordions)) {
      f.accordions.forEach((a) => collectFieldDefaults(a.fields || [], out));
    }
  });
  return out;
}
