import { motion } from 'framer-motion';
import { Pencil, Plus, Minus, CheckCircle2, ShoppingCart, TrendingDown } from 'lucide-react';
import type { InventoryItem } from '../types';
import { predict, statusBadgeClass, statusColor } from '../lib/prediction';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { fmtQty, fmtDate } from '../lib/storage';

const FILL: Record<string, string> = {
  'Turmeric Powder': '#f59e0b', 'Red Chilli Powder': '#dc2626', 'Coriander Powder': '#84cc16',
  'Garam Masala': '#b45309', 'Rice': '#e7e5e4', 'Wheat Flour (Atta)': '#fde68a', 'Maida': '#fafaf9',
  'Dal': '#fbbf24', 'Cooking Oil': '#facc15', 'Ghee': '#fde047', 'Salt': '#f8fafc',
  'Sugar': '#fbcfe8', 'Tea': '#a3e635', 'Coffee': '#92400e', 'Cumin': '#d6d3d1', 'Black Pepper': '#78716c',
  'Mustard Seeds': '#facc15', 'Milk': '#e0f2fe', 'Butter': '#fde68a', 'Paneer': '#fef3c7',
};

export default function ProductCard({ item, onEdit, onAddStock, onUse, onFinish, onAddToList }: {
  item: InventoryItem; onEdit: () => void; onAddStock: () => void; onUse: () => void; onFinish: () => void; onAddToList: () => void;
}) {
  const { config } = useApp();
  const p = predict(item, config);
  const fillColor = FILL[item.name] ?? '#a7f3d0';
  const pct = Math.min(100, Math.max(0, (item.quantity / Math.max(1, item.reorderQty || item.quantity || 1)) * 100));
  const daysText = p.daysRemaining === null ? t(config.language, 'noData') : `${Math.ceil(p.daysRemaining)} ${t(config.language, 'daysLeft')}`;
  const lang = config.language;

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-lg transition overflow-hidden flex flex-col">
      <div className={`bg-gradient-to-br ${item.color} p-4 flex items-start justify-between gap-2`}>
        <div className="flex items-center gap-3">
          {['Turmeric Powder','Red Chilli Powder','Coriander Powder','Garam Masala','Rice','Wheat Flour (Atta)','Maida','Dal','Cooking Oil','Ghee','Salt','Sugar','Tea','Coffee','Cumin','Black Pepper','Mustard Seeds'].includes(item.name) ? (
            <div className="jar w-14 h-16 bg-white/60 shrink-0">
              <div className="jar-fill" style={{ height: `${Math.min(85, Math.max(8, pct))}%`, background: fillColor }} />
              <span className="absolute inset-0 flex items-center justify-center text-xl">{item.icon}</span>
            </div>
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-white/70 flex items-center justify-center text-3xl shadow-sm shrink-0">{item.icon}</div>
          )}
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 dark:text-white leading-tight truncate">{item.name}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{item.category}</p>
          </div>
        </div>
        <span className={`text-[10px] font-bold px-2 py-1 rounded-full whitespace-nowrap ${statusBadgeClass(p.status)}`}>{p.statusLabel}</span>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="flex items-end justify-between">
          <div>
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{fmtQty(item.quantity)}</span>
            <span className="text-sm text-slate-500 dark:text-slate-400 ml-1">{item.unit}</span>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1 justify-end"><TrendingDown size={12} /> {daysText}</p>
            <p className="text-[11px] text-slate-400">{t(lang, 'lastUpdated')}: {fmtDate(item.lastUpdated)}</p>
          </div>
        </div>
        <div>
          <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className={`h-full rounded-full ${statusColor(p.status)} transition-all`} style={{ width: `${pct}%` }} />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">{t(lang, 'progress')}: {Math.round(pct)}%</p>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{p.message}</p>
        <div className="grid grid-cols-4 gap-1.5 mt-auto pt-1">
          <button onClick={onEdit} title={t(lang,'editItem')} className="flex flex-col items-center gap-0.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 py-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200"><Pencil size={15} />{t(lang,'editItem')}</button>
          <button onClick={onAddStock} title={t(lang,'addStock')} className="flex flex-col items-center gap-0.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 hover:bg-emerald-100 dark:hover:bg-emerald-800/40 py-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"><Plus size={15} />{t(lang,'addStock')}</button>
          <button onClick={onUse} title={t(lang,'recordUse')} className="flex flex-col items-center gap-0.5 rounded-xl bg-amber-50 dark:bg-amber-900/30 hover:bg-amber-100 dark:hover:bg-amber-800/40 py-2 text-[11px] font-semibold text-amber-700 dark:text-amber-300"><Minus size={15} />{t(lang,'recordUse')}</button>
          <button onClick={onFinish} title={t(lang,'markFinished')} className="flex flex-col items-center gap-0.5 rounded-xl bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-800/40 py-2 text-[11px] font-semibold text-red-700 dark:text-red-300"><CheckCircle2 size={15} />{t(lang,'markFinished')}</button>
        </div>
        <button onClick={onAddToList} className="w-full rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-2 text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-90"><ShoppingCart size={14} /> {t(lang,'addToList')}</button>
      </div>
    </motion.div>
  );
}
