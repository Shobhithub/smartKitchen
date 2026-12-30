/** Binary-heap Priority Queue (max-heap by priority). enqueue/dequeue — O(log n) */
export class PriorityQueue<T> {
  private heap: { value: T; priority: number }[] = [];
  enqueue(value: T, priority: number): void {
    this.heap.push({ value, priority });
    this.bubbleUp(this.heap.length - 1);
  }
  dequeue(): T | undefined {
    if (this.heap.length === 0) return undefined;
    const top = this.heap[0].value;
    const last = this.heap.pop()!;
    if (this.heap.length > 0) { this.heap[0] = last; this.bubbleDown(0); }
    return top;
  }
  peek(): T | undefined { return this.heap[0]?.value; }
  isEmpty(): boolean { return this.heap.length === 0; }
  size(): number { return this.heap.length; }
  sorted(): T[] {
    const copy = [...this.heap].sort((a, b) => b.priority - a.priority);
    return copy.map(x => x.value);
  }
  clear(): void { this.heap = []; }
  private bubbleUp(i: number) {
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (this.heap[p].priority >= this.heap[i].priority) break;
      [this.heap[p], this.heap[i]] = [this.heap[i], this.heap[p]];
      i = p;
    }
  }
  private bubbleDown(i: number) {
    const n = this.heap.length;
    for (;;) {
      let largest = i;
      const l = 2 * i + 1, r = 2 * i + 2;
      if (l < n && this.heap[l].priority > this.heap[largest].priority) largest = l;
      if (r < n && this.heap[r].priority > this.heap[largest].priority) largest = r;
      if (largest === i) break;
      [this.heap[i], this.heap[largest]] = [this.heap[largest], this.heap[i]];
      i = largest;
    }
  }
}
