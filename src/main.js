import { algorithms } from './algorithms.js';
import { Grid, pathCost } from './grid.js';
import { randomWeights, recursiveDivision } from './maze.js';

const ROWS = 25;
const COLS = 51; // odd sizes keep mazes fully connected

const grid = new Grid(COLS, ROWS);
let start = grid.index(11, 9);
let end = grid.index(11, 41);
let animating = false;
let animationToken = 0;

const board = document.getElementById('board');
const algoSelect = document.getElementById('algorithm');
const speedInput = document.getElementById('speed');
const stats = document.getElementById('stats');
const cells = [];

// ---------------------------------------------------------------- rendering

function buildBoard() {
  board.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < ROWS * COLS; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.index = String(i);
    cells.push(cell);
    fragment.append(cell);
  }
  board.append(fragment);
  paintAll();
}

function paint(i) {
  const cell = cells[i];
  cell.classList.toggle('wall', grid.isWall(i));
  cell.classList.toggle('weight', !!grid.weights[i] && !grid.isWall(i));
  cell.classList.toggle('start', i === start);
  cell.classList.toggle('end', i === end);
}

function paintAll() {
  for (let i = 0; i < cells.length; i++) paint(i);
}

function clearPath() {
  animationToken++; // stops any running animation
  animating = false;
  cells.forEach((c) => c.classList.remove('visited', 'path'));
  stats.textContent = '';
}

// ---------------------------------------------------------------- animation

function delayForSpeed() {
  // speed 1 (slow) .. 10 (instant)
  const speed = Number(speedInput.value);
  return speed >= 10 ? 0 : (10 - speed) * 6;
}

function animate(sequence, className, token) {
  return new Promise((resolve) => {
    let i = 0;
    const perFrame = delayForSpeed() === 0 ? sequence.length : Math.max(1, Math.round(12 / delayForSpeed()));
    const step = () => {
      if (token !== animationToken) return resolve(false);
      for (let n = 0; n < perFrame && i < sequence.length; n++, i++) {
        cells[sequence[i]].classList.add(className);
      }
      if (i < sequence.length) setTimeout(() => requestAnimationFrame(step), delayForSpeed());
      else resolve(true);
    };
    step();
  });
}

async function visualize() {
  clearPath();
  const algo = algorithms[algoSelect.value];
  const t0 = performance.now();
  const { visited, path } = algo.run(grid, start, end);
  const ms = performance.now() - t0;

  animating = true;
  const token = animationToken;
  const finished = await animate(visited.filter((i) => i !== start && i !== end), 'visited', token);
  if (!finished) return;
  await animate(path, 'path', token);
  animating = false;

  stats.textContent = path.length
    ? `${algo.name}: explored ${visited.length} cells · path ${path.length - 1} steps · cost ${pathCost(grid, path)} · computed in ${ms.toFixed(2)} ms`
    : `${algo.name}: no path found after exploring ${visited.length} cells`;
  if (!algo.weighted && grid.weights.some(Boolean)) {
    stats.textContent += ' · note: this algorithm ignores weights';
  }
}

// ---------------------------------------------------------------- editing

let dragging = null; // 'wall' | 'erase' | 'weight' | 'start' | 'end'

function cellFromEvent(event) {
  const el = document.elementFromPoint(event.clientX, event.clientY);
  return el?.classList.contains('cell') ? Number(el.dataset.index) : null;
}

function applyDrag(i) {
  if (i === null) return;
  if (dragging === 'start' || dragging === 'end') {
    if (grid.isWall(i) || i === (dragging === 'start' ? end : start)) return;
    const old = dragging === 'start' ? start : end;
    if (dragging === 'start') start = i;
    else end = i;
    paint(old);
    paint(i);
    return;
  }
  if (i === start || i === end) return;
  if (dragging === 'wall') {
    grid.walls[i] = 1;
    grid.weights[i] = 0;
  } else if (dragging === 'weight') {
    if (!grid.isWall(i)) grid.weights[i] = 1;
  } else if (dragging === 'erase') {
    grid.walls[i] = 0;
    grid.weights[i] = 0;
  }
  paint(i);
}

board.addEventListener('pointerdown', (event) => {
  const i = cellFromEvent(event);
  if (i === null) return;
  if (animating) clearPath();
  event.preventDefault();
  board.setPointerCapture(event.pointerId);
  if (i === start) dragging = 'start';
  else if (i === end) dragging = 'end';
  else if (event.shiftKey || document.getElementById('mode-weight').checked) dragging = grid.weights[i] ? 'erase' : 'weight';
  else dragging = grid.isWall(i) ? 'erase' : 'wall';
  applyDrag(i);
});
board.addEventListener('pointermove', (event) => dragging && applyDrag(cellFromEvent(event)));
board.addEventListener('pointerup', () => (dragging = null));
board.addEventListener('pointercancel', () => (dragging = null));

// ---------------------------------------------------------------- controls

/** Moves a point to the nearest odd row/column, which mazes always keep open. */
const snapOdd = (index) => {
  const { row, col } = grid.position(index);
  const odd = (v, max) => Math.min(max - 2, v % 2 ? v : v + 1);
  return grid.index(odd(row, ROWS), odd(col, COLS));
};

document.getElementById('visualize').addEventListener('click', visualize);
document.getElementById('clear-path').addEventListener('click', clearPath);
document.getElementById('clear-board').addEventListener('click', () => {
  clearPath();
  grid.clearWalls();
  paintAll();
});
document.getElementById('maze').addEventListener('click', async () => {
  clearPath();
  grid.clearWalls();
  start = snapOdd(start);
  end = snapOdd(end);
  paintAll();
  const token = animationToken;
  const walls = recursiveDivision(grid, [start, end]);
  walls.forEach((i) => (grid.walls[i] = 0)); // reveal them one by one
  animating = true;
  for (let n = 0; n < walls.length; n += 8) {
    if (token !== animationToken) return;
    walls.slice(n, n + 8).forEach((i) => {
      grid.walls[i] = 1;
      paint(i);
    });
    await new Promise(requestAnimationFrame);
  }
  animating = false;
});
document.getElementById('weights').addEventListener('click', () => {
  clearPath();
  randomWeights(grid, 0.25, [start, end]);
  paintAll();
});
algoSelect.addEventListener('change', () => !animating && cells.some((c) => c.classList.contains('path')) && visualize());

buildBoard();
