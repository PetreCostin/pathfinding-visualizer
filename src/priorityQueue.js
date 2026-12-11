/**
 * Binary min-heap. push and pop are O(log n), which makes Dijkstra and A*
 * O((V + E) log V) instead of O(V²) with a plain array scan.
 * Ties are broken by insertion order, so results are deterministic.
 */
export class PriorityQueue {
  #heap = [];
  #counter = 0;

  get size() {
    return this.#heap.length;
  }

  push(value, priority) {
    this.#heap.push({ value, priority, order: this.#counter++ });
    this.#up(this.#heap.length - 1);
  }

  pop() {
    const heap = this.#heap;
    if (heap.length === 0) return undefined;
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      this.#down(0);
    }
    return top.value;
  }

  #less(a, b) {
    const x = this.#heap[a];
    const y = this.#heap[b];
    return x.priority < y.priority || (x.priority === y.priority && x.order < y.order);
  }

  #swap(a, b) {
    [this.#heap[a], this.#heap[b]] = [this.#heap[b], this.#heap[a]];
  }

  #up(i) {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.#less(i, parent)) break;
      this.#swap(i, parent);
      i = parent;
    }
  }

  #down(i) {
    const n = this.#heap.length;
    for (;;) {
      const left = 2 * i + 1;
      const right = left + 1;
      let smallest = i;
      if (left < n && this.#less(left, smallest)) smallest = left;
      if (right < n && this.#less(right, smallest)) smallest = right;
      if (smallest === i) break;
      this.#swap(i, smallest);
      i = smallest;
    }
  }
}
