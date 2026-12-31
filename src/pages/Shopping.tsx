import { useMemo, useState } from 'react';
import { ShoppingCart, Trash2, Check, Zap, AlertTriangle, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';
import { PriorityQueue } from '../dsa/PriorityQueue';
import { statusBadgeClass, urgencyRank } from '../lib/prediction';
import type { Prediction, ShoppingEntry } from '../types';
import { Confirm, EmptyState, Field, inputCls, btnPrimary } from '../components/ui';
import { useToast } from '../hooks/useToast';
import { HOUSEHOLD_CATEGORIES, RESTAURANT_CATEGORIES } from '../lib/seed';
import { fmtQty } from '../lib/storage';

const URGENT_STATUSES: Prediction['status'][] = ['out', 'likelyFinished', 'soon'];

/** Builds a priority queue of shopping entries; higher priority = bought first. */
function buildShoppingPQ(entries: ShoppingEntry[], predMap: Map<string, Prediction>): PriorityQueue<ShoppingEntry> {
  const pq = new PriorityQueue<ShoppingEntry>();
  entries.forEach(e => {
    const p = predMap.get(e.itemId);
    const pr = p ? p.priorityScore : 0;
    pq.enqueue(e, pr);
  });
  return pq;
}

export default function Shopping() {
  const { shopping, items, predictions, config, addToShopping, removeFromShopping, updateShopping, markPurchased, shoppingQueue, customCategories } = useApp();
  const t = useT();
  const toast = useToast();
  const [catFilter, setCatFilter] = useState('all');
  const [prioFilter, setPrioFilter] = useState<'all' | 'urgent' | 'normal'>('all');
  const [editing, setEditing] = useState<Record<string, { qty: string; price: string }>>({});
  const [purchaseTarget, setPurchaseTarget] = useState<ShoppingEntry | null>(null);

  const predMap = useMemo(() => new Map(predictions.map(p => [p.item.id, p])), [predictions]);
  const itemMap = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);

  // Automatic suggestions: every item needing restock that is not yet on the list
  const suggestions = useMemo(() => predictions.filter(p =>
    ['out', 'likelyFinished', 'soon', 'almost', 'low'].includes(p.status) && !shopping.some(s => s.itemId === p.item.id)), [predictions, shopping]);

  const pq = useMemo(() => buildShoppingPQ(shopping, predMap), [shopping, predMap]);
  const ordered = pq.sorted().filter(e => itemMap.has(e.itemId));

  const visible = ordered.filter(e => {
    const it = itemMap.get(e.itemId)!;
    const p = predMap.get(e.itemId);
    if (catFilter !== 'all' && it.category !== catFilter) return false;
    if (prioFilter === 'urgent' && !(p && URGENT_STATUSES.includes(p.status))) return false;
    if (prioFilter === 'normal' && p && URGENT_STATUSES.includes(p.status)) return false;
    return true;
  });

  const total = visible.reduce((s, e) => s + e.qty * e.price, 0);
  const base = config.mode === 'household' ? HOUSEHOLD_CATEGORIES : RESTAURANT_CATEGORIES;
  const cats = [...base, ...customCategories.filter(c => !base.includes(c))];

  const nextUp = shoppingQueue.front();
  const nextItem = nextUp ? itemMap.get(nextUp.itemId) : undefined;

  const saveEdit = (e: ShoppingEntry) => {
    const ed = editing[e.itemId]; if (!ed) return;
    const q = Number(ed.qty), p = Number(ed.price);
    if (!Number.isFinite(q) || q <= 0 || !Number.isFinite(p) || p < 0) { toast(t('invalidQty')); return; }
    updateShopping(e.itemId, { qty: q, price: p });
    setEditing(prev => { const n = { ...prev }; delete n[e.itemId]; return n; });
    toast(t('saved'));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{t('shopping')}</h1>
          <p className="text-sm text-slate-500">{t('smartRestock')} · {shopping.length} {t('itemCount')}</p>
        </div>
        <div className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-2xl px-5 py-3 shadow-lg">
          <p className="text-xs opacity-80">{t('totalEstimate')}</p>
          <p className="text-2xl font-extrabold">₹{Math.round(total).toLocaleString('en-IN')}</p>
        </div>
      </div>

      {nextItem && (
        <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 p-4">
          <Zap className="text-emerald-600" />
          <div className="flex-1 text-sm"><span className="font-bold">{t('shoppingQueue')}:</span> {nextItem.icon} {nextItem.name} — {fmtQty(nextUp!.qty)} {nextItem.unit}</div>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-3">
        <select className={`${inputCls} md:w-64`} value={catFilter} onChange={e => setCatFilter(e.target.value)} aria-label={t('filterCategory')}>
          <option value="all">{t('allCategories')}</option>
          {cats.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold w-fit">
          {(['all', 'urgent', 'normal'] as const).map(p => (
            <button key={p} onClick={() => setPrioFilter(p)} className={`px-3 py-2 rounded-lg ${prioFilter === p ? 'bg-white dark:bg-slate-700 shadow' : 'text-slate-500'}`}>
              {p === 'all' ? t('allCategories') : p === 'urgent' ? t('restockNow') : t('normal')}
            </button>
          ))}
        </div>
      </div>

      {shopping.length === 0 ? (
        <EmptyState icon="🛒" title={t('emptyShopping')} hint={t('noItemsHint')} />
      ) : visible.length === 0 ? (
        <EmptyState icon="🔍" title={t('noResults')} hint={t('tryDifferent')} />
      ) : (
        <ul className="space-y-3">
          <AnimatePresence>
            {visible.map((e, idx) => {
              const it = itemMap.get(e.itemId)!;
              const p = predMap.get(e.itemId);
              const urgent = !!p && URGENT_STATUSES.includes(p.status);
              const ed = editing[e.itemId];
              return (
                <motion.li key={e.itemId} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: 40 }}
                  className={`rounded-2xl bg-white dark:bg-slate-900 border-l-4 shadow-sm p-4 flex flex-col md:flex-row md:items-center gap-3 ${urgent ? 'border-red-500' : 'border-slate-300 dark:border-slate-700'}`}>
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="text-xs font-bold text-slate-400 w-6">#{idx + 1}</span>
                    <span className="text-2xl">{it.icon}</span>
                    <div className="min-w-0">
                      <p className="font-bold truncate">{it.name}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        {p && <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusBadgeClass(p.status)}`}>{p.statusLabel}</span>}
                        {urgent && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-600 text-white flex items-center gap-1"><AlertTriangle size={10} />{t('restockNow')}</span>}
                        <span className="text-[11px] text-slate-500">{it.category}</span>
                      </div>
                    </div>
                  </div>
                  {ed ? (
                    <div className="flex items-end gap-2">
                      <Field label={t('qtyToBuy')}><input className={`${inputCls} w-24`} type="number" step="any" min={0} value={ed.qty} onChange={ev => setEditing(s => ({ ...s, [e.itemId]: { ...ed, qty: ev.target.value } }))} /></Field>
                      <Field label={t('price')}><input className={`${inputCls} w-24`} type="number" step="any" min={0} value={ed.price} onChange={ev => setEditing(s => ({ ...s, [e.itemId]: { ...ed, price: ev.target.value } }))} /></Field>
                      <button className={btnPrimary} onClick={() => saveEdit(e)}><Check size={16} /></button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-4 text-sm">
                      <div><p className="text-xs text-slate-500">{t('qtyToBuy')}</p><p className="font-bold">{fmtQty(e.qty)} {it.unit}</p></div>
                      <div><p className="text-xs text-slate-500">{t('price')}</p><p className="font-bold">₹{Math.round(e.qty * e.price)}</p></div>
                      <button className="text-xs font-semibold text-indigo-600 dark:text-indigo-300" onClick={() => setEditing(s => ({ ...s, [e.itemId]: { qty: String(e.qty), price: String(e.price) } }))}>{t('editItem')}</button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button onClick={() => setPurchaseTarget(e)} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2"><Check size={14} />{t('markPurchased')}</button>
                    <button onClick={() => { removeFromShopping(e.itemId); toast(t('shoppingRemoved')); }} className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30" title={t('remove')}><Trash2 size={16} /></button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {suggestions.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-dashed border-violet-300 dark:border-violet-800">
          <p className="font-bold mb-3 flex items-center gap-2"><ShoppingCart size={16} className="text-violet-500" />{t('smartRestock')} — {t('addToList')}</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map(p => (
              <button key={p.item.id} onClick={() => { addToShopping(p.item.id); toast(t('shoppingAdded')); }}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-xs font-semibold border ${URGENT_STATUSES.includes(p.status) ? 'border-red-300 text-red-700 dark:text-red-300' : 'border-slate-200 dark:border-slate-700'} hover:bg-slate-50 dark:hover:bg-slate-800`}>
                <Plus size={12} />{p.item.icon} {p.item.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <Confirm open={!!purchaseTarget} onClose={() => setPurchaseTarget(null)} title={t('markPurchased')}
        message={t('confirmPurchase')} confirmLabel={t('markPurchased')}
        onConfirm={() => { if (purchaseTarget) { markPurchased(purchaseTarget.itemId); toast(t('purchasedMsg')); } }} />
    </div>
  );
}
