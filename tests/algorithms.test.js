import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { algorithms, astar, bfs, dfs, dijkstra } from '../src/algorithms.js';
import { Grid, pathCost } from '../src/grid.js';
import { recursiveDivision } from '../src/maze.js';
import { PriorityQueue } from '../src/priorityQueue.js';

/** Checks that a path is continuous, avoids walls and connects start to end. */
function assertValidPath(grid, path, start, end) {
  assert.equal(path[0], start);
  assert.equal(path.at(-1), end);
  for (let i = 1; i < path.length; i++) {
    assert.ok(!grid.isWall(path[i]), 'path goes through a wall');
    assert.equal(grid.manhattan(path[i - 1], path[i]), 1, 'path is not continuous');
  }
}

describe('PriorityQueue', () => {
  it('pops in priority order, ties in insertion order', () => {
    const q = new PriorityQueue();
    [['c', 3], ['a', 1], ['b', 2], ['a2', 1], ['d', 0]].forEach(([v, p]) => q.push(v, p));
    const out = [];
    while (q.size) out.push(q.pop());
    assert.deepEqual(out, ['d', 'a', 'a2', 'b', 'c']);
    assert.equal(q.pop(), undefined);
  });
});

describe('shortest paths on an open grid', () => {
  const { grid, start, end } = Grid.fromAscii([
    'S.......',
    '........',
    '.......E',
  ]);

  for (const [name, run] of Object.entries({ bfs, dijkstra, astar })) {
    it(`${name} finds a shortest path`, () => {
      const { path } = run(grid, start, end);
      assertValidPath(grid, path, start, end);
      assert.equal(path.length - 1, 9); // 7 right + 2 down
    });
  }

  it('A* explores far fewer cells than Dijkstra', () => {
    // Start and end in the middle of a big grid: Dijkstra spreads out in every
    // direction, while A* heads straight for the target.
    const big = new Grid(41, 21);
    const s = big.index(10, 5);
    const e = big.index(10, 35);
    const a = astar(big, s, e);
    const d = dijkstra(big, s, e);
    assert.equal(a.path.length, d.path.length); // both optimal
    assert.ok(a.visited.length * 5 < d.visited.length, `${a.visited.length} vs ${d.visited.length}`);
  });
});

describe('walls and weights', () => {
  it('routes around walls', () => {
    const { grid, start, end } = Grid.fromAscii([
      'S.#....',
      '..#.##.',
      '..#..#.',
      '.....#E',
    ]);
    for (const { run } of Object.values(algorithms)) {
      assertValidPath(grid, run(grid, start, end).path, start, end);
    }
  });

  it('weighted algorithms avoid expensive cells, BFS does not', () => {
    const { grid, start, end } = Grid.fromAscii([
      'SwwwE',
      '.....',
    ]);
    const cheap = dijkstra(grid, start, end).path;
    assert.equal(pathCost(grid, cheap), 6); // down, 4 right, up
    assert.deepEqual(astar(grid, start, end).path, cheap);
    assert.equal(pathCost(grid, bfs(grid, start, end).path), 16); // straight through the weights
  });

  it('returns an empty path when the target is unreachable', () => {
    const { grid, start, end } = Grid.fromAscii([
      'S.#..',
      '..#.E',
      '###..',
    ]);
    for (const { run } of Object.values(algorithms)) {
      const { path, visited } = run(grid, start, end);
      assert.deepEqual(path, []);
      assert.equal(visited.length, 4);
    }
  });

  it('DFS finds a path, but not necessarily the shortest', () => {
    const { grid, start, end } = Grid.fromAscii([
      '.....',
      '.S..E',
      '.....',
    ]);
    const path = dfs(grid, start, end).path;
    assertValidPath(grid, path, start, end);
    assert.ok(path.length - 1 >= 3);
  });
});

describe('recursive division maze', () => {
  it('is reproducible with a seed and keeps start and end reachable', () => {
    const make = () => {
      const grid = new Grid(31, 21);
      const start = grid.index(1, 1);
      const end = grid.index(19, 29);
      recursiveDivision(grid, [start, end], 1234);
      return { grid, start, end };
    };
    const a = make();
    const b = make();
    assert.deepEqual(a.grid.walls, b.grid.walls);

    const { path } = bfs(a.grid, a.start, a.end);
    assertValidPath(a.grid, path, a.start, a.end);
  });

  it('keeps every open cell connected (a perfect maze)', () => {
    const grid = new Grid(25, 15);
    recursiveDivision(grid, [], 99);
    const open = [...grid.walls.keys()].filter((i) => !grid.isWall(i));
    const reached = bfs(grid, open[0], -1).visited.length; // -1 = explore everything
    assert.equal(reached, open.length);
  });
});
