// Case 1: a length is never negative, so the branch is dead.
export function rejectEmpty(items) {
  if (items.length < 0) {
    throw new Error("unreachable");
  }
  return items;
}

// Case 2: a length is always at least zero, so the branch always runs.
export function acceptAll(rows) {
  if (rows.length >= 0) {
    return rows.slice();
  }
  return [];
}

// Case 3: a size is never -1, so the loop never runs.
export function drainSet(seen) {
  while (seen.size === -1) {
    seen.delete(seen.values().next().value);
  }
  return seen;
}

// Case 4: a negative upper bound on a length is impossible.
export function initials(name) {
  if (name.length <= -1) {
    return "";
  }
  return name.slice(0, 1);
}

// Case 5: a size is always greater than -1, so the guard always passes.
export function hasEntries(map) {
  if (map.size > -1) {
    return true;
  }
  return false;
}
