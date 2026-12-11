export const WEIGHT_COST = 5;

/**
 * Grid model with no DOM code. Cells are numbered row by row:
 * index = row * width + col.
 */
export class Grid {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.walls = new Uint8Array(width * height);
    this.weights = new Uint8Array(width * height);
  }

  index(row, col) {
    return row * this.width + col;
  }

  position(index) {
    return { row: Math.floor(index / this.width), col: index % this.width };
  }

  inBounds(row, col) {
    return row >= 0 && row < this.height && col >= 0 && col < this.width;
  }

  isWall(index) {
    return this.walls[index] === 1;
  }

  /** Cost of stepping onto a cell: 1, or WEIGHT_COST for weighted cells. */
  cost(index) {
    return this.weights[index] ? WEIGHT_COST : 1;
  }

  /** Walkable neighbours in a fixed order (up, right, down, left), so runs are reproducible. */
  neighbors(index) {
    const { row, col } = this.position(index);
    const result = [];
    for (const [dr, dc] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
      const r = row + dr;
      const c = col + dc;
      if (this.inBounds(r, c)) {
        const n = this.index(r, c);
        if (!this.isWall(n)) result.push(n);
      }
    }
    return result;
  }

  manhattan(a, b) {
    const pa = this.position(a);
    const pb = this.position(b);
    return Math.abs(pa.row - pb.row) + Math.abs(pa.col - pb.col);
  }

  clearWalls() {
    this.walls.fill(0);
    this.weights.fill(0);
  }

  /** Builds a grid from ASCII art: '#' wall, 'w' weight, 'S' start, 'E' end. Handy in tests. */
  static fromAscii(lines) {
    const rows = lines.map((l) => l.trim()).filter(Boolean);
    const grid = new Grid(rows[0].length, rows.length);
    let start = -1;
    let end = -1;
    rows.forEach((line, r) =>
      [...line].forEach((ch, c) => {
        const i = grid.index(r, c);
        if (ch === '#') grid.walls[i] = 1;
        if (ch === 'w') grid.weights[i] = 1;
        if (ch === 'S') start = i;
        if (ch === 'E') end = i;
      }),
    );
    return { grid, start, end };
  }
}

/** Follows the parent links back from the end node. */
export function reconstructPath(parents, start, end) {
  if (start === end) return [start];
  if (parents[end] === -1) return [];
  const path = [];
  for (let node = end; node !== -1; node = parents[node]) path.push(node);
  return path.reverse();
}

export function pathCost(grid, path) {
  return path.slice(1).reduce((sum, node) => sum + grid.cost(node), 0);
}
