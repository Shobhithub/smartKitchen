import { useMemo, useState } from 'react';
import { Trash2, Search, Link2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';
import { EmptyState, inputCls, Confirm } from '../components/ui';
import { fmtDate, fmtQty } from '../lib/storage';
import type { ConsumptionEvent } from '../types';
import { useToast } from '../hooks/useToast';
import { SinglyLinkedList } from '../dsa/LinkedList';
import { buildHistoryList } from '../lib/analytics';

const TYPE_STYLE: Record<ConsumptionEvent['type'], string> = {
  consumption: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  purchase: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  adjustment: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
  finished: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
  recipe: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200',
};

export default function History() {
  const { history, items } = useApp();
  const t = useT();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ConsumptionEvent['type']>('all');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [localRemoved, setLocalRemoved] = useState<Set<string>>(new Set());

  // Linked list (chronological). Newest-first view is produced by insertAtBeginning.
  const list = useMemo(() => {
    const visible = history.filter(e => !localRemoved.has(e.id));
    return buildHistoryList(visible);
  }, [history, localRemoved]);

  const newestFirst = useMemo(() => {
    const ll = new SinglyLinkedList<ConsumptionEvent>();
    list.traverse(e => ll.insertAtBeginning(e));
    return ll.toArray();
  }, [list]);

  const rows = newestFirst.filter(e =>
    (typeFilter === 'all' || e.type === typeFilter) &&
    (!query.trim() || e.itemName.toLowerCase().includes(query.trim().toLowerCase()) || (e.notes ?? '').toLowerCase().includes(query.trim().toLowerCase())));

  const hasItem = (id: string) => items.some(i => i.id === id);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{t('history')}</h1>
          <p className="text-sm text-slate-500 flex items-center gap-1"><Link2 size={14} /> {list.size()} · {t('listView')}</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className={`${inputCls} pl-9`} placeholder={t('searchPlaceholder')} value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <select className={`${inputCls} md:w-56`} value={typeFilter} onChange={e => setTypeFilter(e.target.value as typeof typeFilter)}>
          <option value="all">{t('allCategories')}</option>
          {(['consumption', 'purchase', 'adjustment', 'finished', 'recipe'] as const).map(k => <option key={k} value={k}>{t(k)}</option>)}
        </select>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon="📜" title={t('emptyHistory')} hint={t('noItemsHint')} />
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden">
          <ol className="relative">
            {rows.slice(0, 200).map((e, i) => (
              <li key={e.id} className="flex items-start gap-4 px-5 py-4 border-b last:border-0 border-slate-100 dark:border-slate-800">
                <div className="flex flex-col items-center">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 mt-1.5" />
                  {i < rows.length - 1 && <span className="w-px flex-1 bg-slate-200 dark:bg-slate-700 mt-1" style={{ minHeight: 24 }} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{e.itemName}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${TYPE_STYLE[e.type]}`}>{t(e.type)}</span>
                    {!hasItem(e.itemId) && <span className="text-[10px] text-slate-400">(deleted)</span>}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                    {e.type === 'purchase' ? '+' : '−'}{fmtQty(e.consumedQty)} · {fmtQty(e.previousQty)} → {fmtQty(e.remainingQty)}
                  </p>
                  <p className="text-xs text-slate-400">{fmtDate(e.timestamp)} {new Date(e.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{e.notes ? ` · ${e.notes}` : ''}</p>
                </div>
                <button title={t('deleteItem')} onClick={() => setDeleteId(e.id)} className="p-2 text-slate-400 hover:text-red-600 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/30"><Trash2 size={15} /></button>
              </li>
            ))}
          </ol>
        </div>
      )}

      <Confirm open={!!deleteId} onClose={() => setDeleteId(null)} title={t('deleteItem')} message={t('confirmDelete')} confirmLabel={t('deleteItem')}
        onConfirm={() => { if (deleteId) { setLocalRemoved(s => new Set(s).add(deleteId)); toast(t('deleted')); } }} />
    </div>
  );
}
