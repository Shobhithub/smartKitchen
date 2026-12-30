import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';
import ProductCard from '../components/ProductCard';
import ItemForm, { QuantityModal } from '../components/ItemForm';
import { Confirm, EmptyState, inputCls, btnPrimary } from '../components/ui';
import type { InventoryItem } from '../types';
import { HOUSEHOLD_CATEGORIES, RESTAURANT_CATEGORIES } from '../lib/seed';
import { urgencyRank, classifyStatus } from '../lib/prediction';
import { useToast } from '../hooks/useToast';

type SortKey = 'urgency' | 'name' | 'qty' | 'updated';

export default function Inventory({ initialCategory }: { initialCategory?: string | null }) {
  const { items, config, deleteItem, adjustStock, markFinished, addToShopping, predictions, customCategories } = useApp();
  const t = useT();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string>(initialCategory ?? 'all');
  const [sort, setSort] = useState<SortKey>('urgency');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | undefined>();
  const [stockTarget, setStockTarget] = useState<{ item: InventoryItem; mode: 'add' | 'use' } | null>(null);
  const [finishTarget, setFinishTarget] = useState<InventoryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);

  const base = config.mode === 'household' ? HOUSEHOLD_CATEGORIES : RESTAURANT_CATEGORIES;
  const categories = [...base, ...customCategories.filter(c => !base.includes(c))];
  const predMap = useMemo(() => new Map(predictions.map(p => [p.item.id, p])), [predictions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = items.filter(it => (cat === 'all' || it.category === cat) && (!q || it.name.toLowerCase().includes(q) || it.category.toLowerCase().includes(q)));
    list = [...list].sort((a, b) => {
      switch (sort) {
        case 'name': return a.name.localeCompare(b.name);
        case 'qty': return a.quantity - b.quantity;
        case 'updated': return new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime();
        default: return urgencyRank(classifyStatus(a, config)) - urgencyRank(classifyStatus(b, config));
      }
    });
    return list;
  }, [items, query, cat, sort, config]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach(it => m.set(it.category, (m.get(it.category) ?? 0) + 1));
    return m;
  }, [items]);

  const openNew = () => { setEditing(undefined); setFormOpen(true); };
  const openEdit = (it: InventoryItem) => { setEditing(it); setFormOpen(true); };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold">{t('inventory')}</h1>
          <p className="text-sm text-slate-500">{items.length} {t('itemCount')}</p>
        </div>
        <button className={btnPrimary} onClick={openNew}><Plus size={18} /> {t('addItem')}</button>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className={`${inputCls} pl-9`} placeholder={t('searchPlaceholder')} value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <select className={`${inputCls} md:w-56`} value={sort} onChange={e => setSort(e.target.value as SortKey)} aria-label={t('sortBy')}>
          <option value="urgency">{t('sortBy')}: {t('priority')}</option>
          <option value="name">{t('sortBy')}: {t('itemName')}</option>
          <option value="qty">{t('sortBy')}: {t('quantity')}</option>
          <option value="updated">{t('sortBy')}: {t('lastUpdated')}</option>
        </select>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <CatChip active={cat === 'all'} onClick={() => setCat('all')} label={`${t('allCategories')} (${items.length})`} />
        {categories.map(c => (
          <CatChip key={c} active={cat === c} onClick={() => setCat(c)} label={`${c} (${counts.get(c) ?? 0})`} />
        ))}
      </div>

      {items.length === 0 ? (
        <EmptyState icon="🧺" title={t('noItems')} hint={t('noItemsHint')} />
      ) : filtered.length === 0 ? (
        <EmptyState icon="🔍" title={t('noResults')} hint={t('tryDifferent')} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {filtered.map(it => {
              return (
                <ProductCard key={it.id} item={it}
                  onEdit={() => openEdit(it)}
                  onAddStock={() => setStockTarget({ item: it, mode: 'add' })}
                  onUse={() => setStockTarget({ item: it, mode: 'use' })}
                  onFinish={() => setFinishTarget(it)}
                  onAddToList={() => { addToShopping(it.id); toast(t('shoppingAdded')); }}
                />
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <ItemForm open={formOpen} onClose={() => setFormOpen(false)} existing={editing} defaultCategory={cat !== 'all' ? cat : undefined}
        onDelete={() => { setFormOpen(false); setDeleteTarget(editing ?? null); }} />

      <QuantityModal open={!!stockTarget} onClose={() => setStockTarget(null)}
        title={stockTarget?.mode === 'add' ? t('addStock') : t('recordUse')}
        label={`${stockTarget?.item.name ?? ''} (${stockTarget?.item.unit ?? ''})`}
        confirmLabel={stockTarget?.mode === 'add' ? t('addStock') : t('recordUse')}
        max={stockTarget?.mode === 'use' ? stockTarget.item.quantity : undefined}
        onConfirm={(qty) => {
          if (!stockTarget) return;
          if (stockTarget.mode === 'add') { adjustStock(stockTarget.item.id, qty, 'purchase'); toast(t('stockAdded')); }
          else { adjustStock(stockTarget.item.id, -qty, 'consumption'); toast(t('stockUsed')); }
        }} />

      <Confirm open={!!finishTarget} onClose={() => setFinishTarget(null)} title={t('markFinished')}
        message={finishTarget ? `${finishTarget.name}: ${t('markFinished')}?` : ''} confirmLabel={t('markFinished')}
        onConfirm={() => { if (finishTarget) { markFinished(finishTarget.id); toast(t('markedFinished')); } }} />

      <Confirm open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title={t('deleteItem')}
        message={t('confirmDelete')} confirmLabel={t('deleteItem')}
        onConfirm={() => { if (deleteTarget) { deleteItem(deleteTarget.id); toast(t('deleted')); } }} />
    </div>
  );
}

function CatChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className={`whitespace-nowrap px-3.5 py-2 rounded-full text-xs font-semibold border transition ${active ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400'}`}>{label}</button>
  );
}
