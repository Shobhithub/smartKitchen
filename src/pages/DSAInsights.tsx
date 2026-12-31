import { useMemo } from 'react';
import { Layers, ListOrdered, Link2, Network, Binary, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';
import { EmptyState } from '../components/ui';
import { fmtQty } from '../lib/storage';

export default function DSAInsights() {
  const { undoLabel, canUndo, shoppingQueue, historyList, categoryTree, shopping, items, history } = useApp();
  const t = useT();

  const bfs = useMemo(() => categoryTree.toArrayBFS().slice(0, 14), [categoryTree]);
  const dfs = useMemo(() => categoryTree.toArrayDFS().slice(0, 14), [categoryTree]);
  const queueArr = shoppingQueue.toArray().slice(0, 6);
  const recent = historyList.toArray().slice(-5).reverse();
  const nameOf = (id: string) => items.find(i => i.id === id)?.name ?? id;

  const cards = [
    { icon: Layers, title: t('undoStack'), color: 'from-violet-500 to-purple-600', body: 'Stack (LIFO): the last inventory action is undone first. Undo and Redo use two stacks.', tc: 'push / pop / peek / isEmpty → O(1)' },
    { icon: ListOrdered, title: t('shoppingQueue'), color: 'from-emerald-500 to-teal-600', body: 'Queue (FIFO) holds items waiting to be bought. A Priority Queue (binary heap) orders them by urgency.', tc: 'enqueue / dequeue → O(1) / O(log n)' },
    { icon: Link2, title: t('historyList'), color: 'from-sky-500 to-blue-600', body: 'Singly linked list stores every consumption event in time order with previous, consumed and remaining quantities.', tc: 'insertAtEnd O(1), search / traverse O(n)' },
    { icon: Network, title: t('categoryTree'), color: 'from-amber-500 to-orange-600', body: 'N-ary tree: Inventory → Category → Item. Supports DFS and BFS traversal plus search.', tc: 'addChild O(1), search / DFS / BFS O(n)' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2"><Binary className="text-emerald-600" />{t('howDsa')}</h1>
        <p className="text-sm text-slate-500 mt-1">Every structure below is wired into real inventory logic — not decoration.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {cards.map(c => (
          <div key={c.title} className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
            <div className={`bg-gradient-to-r ${c.color} p-4 text-white flex items-center gap-3`}><c.icon /><p className="font-bold">{c.title}</p></div>
            <div className="p-5 space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">{c.body}</p>
              <p className="text-xs font-mono bg-slate-100 dark:bg-slate-800 rounded-lg px-3 py-2">{c.tc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Panel title={`${t('undoStack')} — ${t('undo')}`} icon={<Layers size={16} />}>
          {canUndo ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-full max-w-xs rounded-2xl border-2 border-violet-400 bg-violet-50 dark:bg-violet-900/30 p-4 text-center">
                <p className="text-xs text-violet-600 dark:text-violet-300 font-bold uppercase">top of stack</p>
                <p className="font-bold">{undoLabel}</p>
              </div>
              <p className="text-xs text-slate-500">peek() → "{undoLabel}"</p>
            </div>
          ) : <EmptyState icon="🥞" title={t('noResults')} hint={t('noItemsHint')} />}
        </Panel>

        <Panel title={t('shoppingQueue')} icon={<ListOrdered size={16} />}>
          {queueArr.length === 0 ? <EmptyState icon="🛒" title={t('emptyShopping')} /> : (
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              <span className="text-xs font-bold text-slate-500">front →</span>
              {queueArr.map((s, i) => (
                <div key={s.itemId + i} className="shrink-0 rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 px-3 py-2 text-xs font-semibold">
                  {nameOf(s.itemId)} <span className="text-slate-500">× {fmtQty(s.qty)}</span>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-slate-500 mt-2">{shopping.length} queued · dequeue on “{t('markPurchased')}”</p>
        </Panel>

        <Panel title={t('historyList')} icon={<Link2 size={16} />}>
          {history.length === 0 ? <EmptyState icon="🔗" title={t('emptyHistory')} /> : (
            <div className="flex flex-col gap-2">
              {recent.map((e, i) => (
                <div key={e.id} className="flex items-center gap-2 text-xs">
                  <div className="flex flex-col items-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                    {i < recent.length - 1 && <span className="w-px h-4 bg-sky-300" />}
                  </div>
                  <span className="font-semibold">{e.itemName}</span>
                  <span className="text-slate-500">{e.type} · {fmtQty(e.consumedQty)} → {fmtQty(e.remainingQty)}</span>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-slate-500 mt-2">{historyList.size()} nodes</p>
        </Panel>

        <Panel title={t('categoryTree')} icon={<Network size={16} />}>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="font-bold mb-1">DFS (pre-order)</p>
              <p className="font-mono text-slate-600 dark:text-slate-300 break-words">{dfs.join(' → ')}</p>
            </div>
            <div>
              <p className="font-bold mb-1">BFS (level-order)</p>
              <p className="font-mono text-slate-600 dark:text-slate-300 break-words">{bfs.join(' → ')}</p>
            </div>
          </div>
        </Panel>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm">
        <p className="font-bold mb-3 flex items-center gap-2"><Zap size={16} className="text-amber-500" />{t('complexity')}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs uppercase text-slate-500"><th className="py-2">{t('operations')}</th><th>Structure</th><th>Time</th></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[
                ['push / pop / peek (Undo/Redo)', 'Stack (array)', 'O(1) amortized'],
                ['enqueue / dequeue / front', 'Queue (array + head index)', 'O(1) amortized'],
                ['enqueue / dequeue (urgent first)', 'Priority Queue (binary heap)', 'O(log n)'],
                ['sort shopping by priority', 'Heap-sort', 'O(n log n)'],
                ['insertAtBeginning / insertAtEnd', 'Singly linked list', 'O(1)'],
                ['search / deleteNode / traverse', 'Singly linked list', 'O(n)'],
                ['addChild / deleteChild / search', 'N-ary tree', 'O(n) search'],
                ['DFS / BFS traversal', 'N-ary tree', 'O(V + E) = O(n)'],
                ['Status classification per item', 'Threshold rules', 'O(1)'],
                ['Full prediction refresh', 'Map + heap', 'O(n log n)'],
              ].map(([op, ds, tc]) => (
                <tr key={op}><td className="py-2 pr-4">{op}</td><td className="pr-4 text-slate-500">{ds}</td><td className="font-mono text-xs">{tc}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm">
      <p className="font-bold mb-3 flex items-center gap-2">{icon}{title}</p>
      {children}
    </div>
  );
}
