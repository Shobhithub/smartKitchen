import { describe, it, expect } from 'vitest';
import { Stack } from '../dsa/Stack';
import { Queue } from '../dsa/Queue';
import { PriorityQueue } from '../dsa/PriorityQueue';
import { SinglyLinkedList } from '../dsa/LinkedList';
import { TreeNode, buildCategoryTree } from '../dsa/Tree';

describe('Stack', () => {
  it('push / pop / peek / isEmpty are LIFO', () => {
    const s = new Stack<number>();
    expect(s.isEmpty()).toBe(true);
    s.push(1); s.push(2); s.push(3);
    expect(s.peek()).toBe(3);
    expect(s.pop()).toBe(3);
    expect(s.pop()).toBe(2);
    expect(s.peek()).toBe(1);
    expect(s.pop()).toBe(1);
    expect(s.pop()).toBeUndefined();
    expect(s.isEmpty()).toBe(true);
  });
});

describe('Queue', () => {
  it('enqueue / dequeue / front / isEmpty are FIFO', () => {
    const q = new Queue<string>();
    expect(q.isEmpty()).toBe(true);
    q.enqueue('a'); q.enqueue('b'); q.enqueue('c');
    expect(q.front()).toBe('a');
    expect(q.dequeue()).toBe('a');
    expect(q.front()).toBe('b');
    expect(q.dequeue()).toBe('b');
    expect(q.dequeue()).toBe('c');
    expect(q.dequeue()).toBeUndefined();
    expect(q.isEmpty()).toBe(true);
  });
  it('survives many operations (compaction)', () => {
    const q = new Queue<number>();
    for (let i = 0; i < 500; i++) q.enqueue(i);
    for (let i = 0; i < 400; i++) expect(q.dequeue()).toBe(i);
    expect(q.size()).toBe(100);
    expect(q.front()).toBe(400);
  });
});

describe('PriorityQueue', () => {
  it('dequeues highest priority first', () => {
    const pq = new PriorityQueue<string>();
    pq.enqueue('low', 1); pq.enqueue('urgent', 10); pq.enqueue('mid', 5); pq.enqueue('top', 99);
    expect(pq.dequeue()).toBe('top');
    expect(pq.dequeue()).toBe('urgent');
    expect(pq.dequeue()).toBe('mid');
    expect(pq.dequeue()).toBe('low');
    expect(pq.isEmpty()).toBe(true);
  });
  it('sorted() returns descending priority without mutating', () => {
    const pq = new PriorityQueue<number>();
    [3, 1, 4, 1, 5, 9, 2, 6].forEach(n => pq.enqueue(n, n));
    expect(pq.sorted()).toEqual([9, 6, 5, 4, 3, 2, 1, 1]);
    expect(pq.size()).toBe(8);
  });
});

describe('SinglyLinkedList', () => {
  it('insertAtBeginning / insertAtEnd / traverse keep order', () => {
    const l = new SinglyLinkedList<number>();
    l.insertAtEnd(2); l.insertAtBeginning(1); l.insertAtEnd(3);
    expect(l.toArray()).toEqual([1, 2, 3]);
    expect(l.size()).toBe(3);
  });
  it('search and deleteNode', () => {
    const l = new SinglyLinkedList<{ id: string }>();
    ['a', 'b', 'c'].forEach(id => l.insertAtEnd({ id }));
    expect(l.search(v => v.id === 'b')).toEqual({ id: 'b' });
    expect(l.search(v => v.id === 'z')).toBeUndefined();
    expect(l.deleteNode(v => v.id === 'c')).toBe(true);
    expect(l.deleteNode(v => v.id === 'a')).toBe(true);
    expect(l.toArray()).toEqual([{ id: 'b' }]);
    expect(l.deleteNode(v => v.id === 'zz')).toBe(false);
    l.insertAtEnd({ id: 'n' });
    expect(l.toArray().map(x => x.id)).toEqual(['b', 'n']);
  });
});

describe('Tree', () => {
  const build = () => buildCategoryTree(['Vegetables', 'Spices'], new Map([['Vegetables', ['Potato', 'Onion']], ['Spices', ['Turmeric']]]));
  it('builds hierarchy and searches nodes', () => {
    const root = build();
    expect(root.search(v => v === 'Onion')?.parent?.value).toBe('Vegetables');
    expect(root.search(v => v === 'Nope')).toBeNull();
  });
  it('DFS is pre-order and BFS is level-order', () => {
    const root = build();
    expect(root.toArrayDFS()).toEqual(['Inventory', 'Vegetables', 'Potato', 'Onion', 'Spices', 'Turmeric']);
    expect(root.toArrayBFS()).toEqual(['Inventory', 'Vegetables', 'Spices', 'Potato', 'Onion', 'Turmeric']);
  });
  it('addChild and deleteChild', () => {
    const root = new TreeNode('R');
    const a = root.addChild('A');
    a.addChild('x');
    expect(root.deleteChild(v => v === 'x')).toBe(true);
    expect(root.toArrayDFS()).toEqual(['R', 'A']);
    expect(root.deleteChild(v => v === 'A')).toBe(true);
    expect(root.toArrayDFS()).toEqual(['R']);
  });
});
