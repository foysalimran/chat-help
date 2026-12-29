/**
 * Port of the options-framework field dependency engine.
 *
 * Field config shape: dependency = [keys, operators, values] where each part
 * may be "|"-separated to express multiple AND-ed conditions, e.g.
 *   ["a|b", "==|==", "true|v2"]
 *   ["form_options", "any", "get_proposal,both"]
 */

export function isTruthy(v) {
  return v === true || v === 1 || v === "1" || v === "true" || v === "on";
}

function toArray(v) {
  if (Array.isArray(v)) return v.map(String);
  if (v === undefined || v === null || v === "") return [];
  return [String(v)];
}

function evalCondition(current, operator, expected) {
  switch (operator) {
    case "any": {
      const want = String(expected).split(",").map((s) => s.trim());
      const have = toArray(current);
      return want.some((w) => have.includes(w));
    }
    case "not-any": {
      const want = String(expected).split(",").map((s) => s.trim());
      const have = toArray(current);
      return !want.some((w) => have.includes(w));
    }
    case "!=":
      if (expected === "true") return !isTruthy(current);
      if (expected === "false") return isTruthy(current);
      return String(current ?? "") !== String(expected);
    case ">=":
      return parseFloat(current) >= parseFloat(expected);
    case "<=":
      return parseFloat(current) <= parseFloat(expected);
    case ">":
      return parseFloat(current) > parseFloat(expected);
    case "<":
      return parseFloat(current) < parseFloat(expected);
    case "==":
    case "=":
    default:
      if (expected === "true") return isTruthy(current);
      if (expected === "false") return !isTruthy(current);
      return String(current ?? "") === String(expected);
  }
}

/**
 * Returns true when a field should be visible given the current values.
 *
 * Supports both dependency shapes the Codestar configs use:
 *   1. Flat, pipe-separated:  ["a|b", "==|==", "1|v2"]
 *   2. Nested arrays (AND-ed): [["a","==","1"], ["b","==","2"]]
 * In both cases every condition must pass for the field to be visible.
 */
export function isVisible(dependency, values) {
  if (!dependency || !Array.isArray(dependency) || dependency.length < 1) {
    return true;
  }

  // Nested-array form: an array of [key, op, value] condition tuples.
  if (Array.isArray(dependency[0])) {
    return dependency.every((cond) => {
      if (!Array.isArray(cond) || cond.length < 3) return true;
      const key = String(cond[0]).trim();
      const op = String(cond[1] ?? "==").trim();
      const expected = String(cond[2] ?? "").trim();
      return evalCondition(values[key], op, expected);
    });
  }

  if (dependency.length < 3) {
    return true;
  }

  // Flat, pipe-separated form.
  const keys = String(dependency[0]).split("|");
  const ops = String(dependency[1]).split("|");
  const vals = String(dependency[2]).split("|");

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i].trim();
    const op = (ops[i] ?? ops[0] ?? "==").trim();
    const expected = (vals[i] ?? "").trim();
    if (!evalCondition(values[key], op, expected)) {
      return false;
    }
  }
  return true;
}
