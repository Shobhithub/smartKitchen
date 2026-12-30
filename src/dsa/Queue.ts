/** Generic Queue — FIFO shopping queue. enqueue/dequeue/front/isEmpty — O(1) amortized */
export class Queue<T> {
  private items: T[] = [];
  private head = 0;
  enqueue(item: T): void { this.items.push(item); }
  dequeue(): T | undefined {
    if (this.head >= this.items.length) return undefined;
    const v = this.items[this.head++];
    if (this.head > 32 && this.head * 2 > this.items.length) { this.items = this.items.slice(this.head); this.head = 0; }
    return v;
  }
  front(): T | undefined { return this.items[this.head]; }
  isEmpty(): boolean { return this.head >= this.items.length; }
  size(): number { return this.items.length - this.head; }
  toArray(): T[] { return this.items.slice(this.head); }
  clear(): void { this.items = []; this.head = 0; }
}
