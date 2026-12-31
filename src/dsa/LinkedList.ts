/** Singly Linked List — consumption history. insert O(1), search/traverse O(n) */
export class ListNode<T> {
  constructor(public value: T, public next: ListNode<T> | null = null) {}
}
export class SinglyLinkedList<T> {
  head: ListNode<T> | null = null;
  private tail: ListNode<T> | null = null;
  private count = 0;
  insertAtBeginning(value: T): void {
    const node = new ListNode(value, this.head);
    this.head = node;
    if (!this.tail) this.tail = node;
    this.count++;
  }
  insertAtEnd(value: T): void {
    const node = new ListNode(value);
    if (!this.head) { this.head = node; this.tail = node; }
    else { this.tail!.next = node; this.tail = node; }
    this.count++;
  }
  deleteNode(predicate: (v: T) => boolean): boolean {
    let prev: ListNode<T> | null = null;
    let cur = this.head;
    while (cur) {
      if (predicate(cur.value)) {
        if (prev) prev.next = cur.next; else this.head = cur.next;
        if (cur === this.tail) this.tail = prev;
        this.count--;
        return true;
      }
      prev = cur; cur = cur.next;
    }
    return false;
  }
  search(predicate: (v: T) => boolean): T | undefined {
    let cur = this.head;
    while (cur) { if (predicate(cur.value)) return cur.value; cur = cur.next; }
    return undefined;
  }
  traverse(fn: (v: T, index: number) => void): void {
    let cur = this.head; let i = 0;
    while (cur) { fn(cur.value, i++); cur = cur.next; }
  }
  toArray(): T[] { const out: T[] = []; this.traverse(v => out.push(v)); return out; }
  size(): number { return this.count; }
  isEmpty(): boolean { return this.count === 0; }
  clear(): void { this.head = null; this.tail = null; this.count = 0; }
}
