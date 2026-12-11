import { reconstructPath } from './grid.js';
import { PriorityQueue } from './priorityQueue.js';

/**
 * Every algorithm returns:
 *   visited: cells in the order they were explored (used for the animation)
 *   path:    cells from start to end, or [] if the end is unreachable
 */

/** Breadth-first search: shortest path by number of steps. Ignores weights. */
export function bfs(grid, start, end) {
  const parents = new Int32Array(grid.width * grid.height).fill(-1);
  const seen = new Uint8Array(parents.length);
  const visited = [];
  const queue = [start];
  seen[start] = 1;

  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    visited.push(node);
    if (node === end) break;
    for (const next of grid.neighbors(node)) {
      if (!seen[next]) {
        seen[next] = 1;
        parents[next] = node;
        queue.push(next);
      }
    }
  }
  return { visited, path: reconstructPath(parents, start, end) };
}

/** Depth-first search: finds *a* path, usually not the shortest. Shown for contrast. */
export function dfs(grid, start, end) {
  const parents = new Int32Array(grid.width * grid.height).fill(-1);
  const seen = new Uint8Array(parents.length);
  const visited = [];
  const stack = [start];

  while (stack.length > 0) {
    const node = stack.pop();
    if (seen[node]) continue;
    seen[node] = 1;
    visited.push(node);
    if (node === end) break;
    // Reverse so that "up" is explored first, matching the neighbor order.
    for (const next of grid.neighbors(node).reverse()) {
      if (!seen[next]) {
        parents[next] = node;
        stack.push(next);
      }
    }
  }
  return { visited, path: reconstructPath(parents, start, end) };
}

/** Shared core of Dijkstra (heuristic = 0) and A* (heuristic = Manhattan distance). */
function bestFirst(grid, start, end, heuristic) {
  const size = grid.width * grid.height;
  const parents = new Int32Array(size).fill(-1);
  const dist = new Float64Array(size).fill(Infinity);
  const closed = new Uint8Array(size);
  const visited = [];
  const open = new PriorityQueue();

  dist[start] = 0;
  open.push(start, heuristic(start));

  while (open.size > 0) {
    const node = open.pop();
    if (closed[node]) continue; // stale queue entry
    closed[node] = 1;
    visited.push(node);
    if (node === end) break;

    for (const next of grid.neighbors(node)) {
      const candidate = dist[node] + grid.cost(next);
      if (candidate < dist[next]) {
        dist[next] = candidate;
        parents[next] = node;
        open.push(next, candidate + heuristic(next));
      }
    }
  }
  return { visited, path: reconstructPath(parents, start, end) };
}

/** Dijkstra: guaranteed cheapest path with weights. Explores evenly in all directions. */
export function dijkstra(grid, start, end) {
  return bestFirst(grid, start, end, () => 0);
}

/**
 * A*: also guaranteed cheapest, because Manhattan distance never overestimates
 * when every step costs at least 1. It heads toward the target, so it usually
 * explores far fewer cells than Dijkstra.
 */
export function astar(grid, start, end) {
  return bestFirst(grid, start, end, (n) => grid.manhattan(n, end));
}

export const algorithms = {
  astar: { name: 'A* search', run: astar, weighted: true, optimal: true },
  dijkstra: { name: "Dijkstra's algorithm", run: dijkstra, weighted: true, optimal: true },
  bfs: { name: 'Breadth-first search', run: bfs, weighted: false, optimal: true },
  dfs: { name: 'Depth-first search', run: dfs, weighted: false, optimal: false },
};
