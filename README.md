# Pathfinding Visualizer

![CI](https://github.com/PetreCostin/pathfinding-visualizer/actions/workflows/ci.yml/badge.svg)

Watch **A\***, **Dijkstra**, **breadth-first** and **depth-first search** find their way through mazes. Written in **plain JavaScript, HTML and CSS**: no framework, no build step, no dependencies.

**Live demo:** https://petrecostin.github.io/pathfinding-visualizer/

## Features

- Four algorithms with animated exploration and the final path
- Draw walls by clicking and dragging. Add **weights** (cost 5) with Shift+drag. Drag the start and target
- **Maze generation** by recursive division, animated as it's built
- Random weights, to show the difference between weighted and unweighted algorithms
- Stats after each run: cells explored, path length, path cost, compute time
- Speed control, works with pointer and touch, respects `prefers-reduced-motion`

## Algorithms

| Algorithm | Uses weights | Shortest path guaranteed | Strategy |
| --- | --- | --- | --- |
| A\* | yes | yes | Best-first by `g + h`, with an admissible Manhattan heuristic |
| Dijkstra | yes | yes | Best-first by `g` (distance so far) |
| BFS | no | yes, in steps | Queue, explores level by level |
| DFS | no | no | Stack, goes deep first |

Dijkstra and A\* share one implementation (`bestFirst`) with a binary-heap priority queue, so they run in **O((V+E) log V)**. A\* is the same algorithm with a heuristic added.

## Code structure

```
src/
  grid.js            Grid model (typed arrays), neighbors, path rebuilding. No DOM code
  priorityQueue.js   binary min-heap with stable tie-breaking
  algorithms.js      bfs, dfs, dijkstra, astar
  maze.js            seeded recursive-division maze, random weights
  main.js            DOM rendering, pointer input, animation
tests/               11 tests with Node's built-in test runner (node:test)
```

The algorithms don't touch the DOM, so they're tested in Node with small ASCII grids:

```js
const { grid, start, end } = Grid.fromAscii([
  'SwwwE',
  '.....',
]);
dijkstra(grid, start, end); // goes around the weights: cost 6
bfs(grid, start, end);      // goes straight through:    cost 16
```

The tests check path validity (continuous, no walls), optimality, weight handling, unreachable targets, that A\* explores fewer cells than Dijkstra, and that generated mazes are fully connected.

## Run locally

```bash
npm start   # or open index.html through any static server
npm test
```

## License

MIT
