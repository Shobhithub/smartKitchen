/** N-ary Tree — category hierarchy. addChild/search O(n), DFS/BFS O(n) */
export class TreeNode<T> {
  children: TreeNode<T>[] = [];
  constructor(public value: T, public parent: TreeNode<T> | null = null) {}
  addChild(value: T): TreeNode<T> {
    const child = new TreeNode(value, this);
    this.children.push(child);
    return child;
  }
  deleteChild(predicate: (v: T) => boolean): boolean {
    const idx = this.children.findIndex(c => predicate(c.value));
    if (idx >= 0) { this.children.splice(idx, 1); return true; }
    return this.children.some(c => c.deleteChild(predicate));
  }
  search(predicate: (v: T) => boolean): TreeNode<T> | null {
    if (predicate(this.value)) return this;
    for (const c of this.children) { const f = c.search(predicate); if (f) return f; }
    return null;
  }
  dfs(fn: (node: TreeNode<T>, depth: number) => void): void {
    const walk = (n: TreeNode<T>, d: number) => { fn(n, d); n.children.forEach(c => walk(c, d + 1)); };
    walk(this, 0);
  }
  bfs(fn: (node: TreeNode<T>, depth: number) => void): void {
    const q: [TreeNode<T>, number][] = [[this, 0]];
    while (q.length) { const [n, d] = q.shift()!; fn(n, d); n.children.forEach(c => q.push([c, d + 1])); }
  }
  toArrayDFS(): T[] { const out: T[] = []; this.dfs(n => out.push(n.value)); return out; }
  toArrayBFS(): T[] { const out: T[] = []; this.bfs(n => out.push(n.value)); return out; }
}
export function buildCategoryTree(categories: string[], itemsByCategory: Map<string, string[]>): TreeNode<string> {
  const root = new TreeNode('Inventory');
  categories.forEach(cat => {
    const catNode = root.addChild(cat);
    (itemsByCategory.get(cat) ?? []).forEach(name => catNode.addChild(name));
  });
  return root;
}
