/** Seeded PRNG so a maze can be reproduced (and tested). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Recursive division maze: split the area with a wall, leave one gap, and
 * repeat on both halves. Walls go on even rows/columns and gaps on odd ones,
 * which keeps every open cell reachable (a "perfect" maze).
 * Start and end cells are never walled.
 * Returns the walls in the order they were placed, so they can be animated.
 */
export function recursiveDivision(grid, keepClear = [], seed = Date.now()) {
  const rand = mulberry32(seed);
  const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));
  const keep = new Set(keepClear);
  const placed = [];

  const addWall = (r, c) => {
    const i = grid.index(r, c);
    if (!keep.has(i) && !grid.walls[i]) {
      grid.walls[i] = 1;
      placed.push(i);
    }
  };

  // Outer border
  for (let c = 0; c < grid.width; c++) {
    addWall(0, c);
    addWall(grid.height - 1, c);
  }
  for (let r = 0; r < grid.height; r++) {
    addWall(r, 0);
    addWall(r, grid.width - 1);
  }

  const evenBetween = (lo, hi) => {
    const options = [];
    for (let v = lo; v <= hi; v++) if (v % 2 === 0) options.push(v);
    return options.length ? options[randInt(0, options.length - 1)] : -1;
  };
  const oddBetween = (lo, hi) => {
    const options = [];
    for (let v = lo; v <= hi; v++) if (v % 2 === 1) options.push(v);
    return options.length ? options[randInt(0, options.length - 1)] : -1;
  };

  const divide = (top, bottom, left, right) => {
    const height = bottom - top;
    const width = right - left;
    if (height < 2 || width < 2) return;

    const horizontal = height > width || (height === width && rand() < 0.5);
    if (horizontal) {
      const row = evenBetween(top + 1, bottom - 1);
      const gap = oddBetween(left, right);
      if (row === -1 || gap === -1) return;
      for (let c = left; c <= right; c++) if (c !== gap) addWall(row, c);
      divide(top, row - 1, left, right);
      divide(row + 1, bottom, left, right);
    } else {
      const col = evenBetween(left + 1, right - 1);
      const gap = oddBetween(top, bottom);
      if (col === -1 || gap === -1) return;
      for (let r = top; r <= bottom; r++) if (r !== gap) addWall(r, col);
      divide(top, bottom, left, col - 1);
      divide(top, bottom, col + 1, right);
    }
  };

  divide(1, grid.height - 2, 1, grid.width - 2);
  return placed;
}

/** Scatters weights randomly over open cells. */
export function randomWeights(grid, density = 0.2, keepClear = [], seed = Date.now()) {
  const rand = mulberry32(seed);
  const keep = new Set(keepClear);
  for (let i = 0; i < grid.weights.length; i++) {
    grid.weights[i] = !grid.walls[i] && !keep.has(i) && rand() < density ? 1 : 0;
  }
}
