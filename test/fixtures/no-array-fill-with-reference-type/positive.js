// Case 1: an array literal as a fill value leaves one array behind every slot.
export function emptyRows(count) {
  const rows = new Array(count).fill([]);
  rows[0].push("first");
  return rows;
}

// Case 2: an object literal is one object, so every slot sees the same keys.
export function resetCells(cells) {
  cells.fill({});
  return cells;
}

// Case 3: a constructed instance is shared by every slot.
export function blankIndex(slots) {
  slots.fill(new Map());
  return slots;
}

// Case 4: an array literal fill value inside a method body.
export class Grid {
  clear(row) {
    row.fill([0, 0]);
    return row;
  }
}

// Case 5: an object literal whose value comes from a parameter.
export function seeds(buckets, size) {
  return buckets.fill({ size, hits: 0 }).slice(0, size);
}
