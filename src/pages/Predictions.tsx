import { useState } from 'react';
import { Flame, Save, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';
import { statusBadgeClass, statusColor, effectiveDailyConsumption } from '../lib/prediction';
import { Field, inputCls, btnPrimary, EmptyState } from '../components/ui';
import { useToast } from '../hooks/useToast';
import { fmtQty } from '../lib/storage';

export default function Predictions() {
  const { predictions, items, config, gas, setGas, setConfig, updateItem, historyList } = useApp();
  const t = useT();
  const toast = useToast();
  const [filter, setFilter] = useState<'all' | 'urgent'>('all');

  const list = predictions.filter(p => filter === 'all' || ['out', 'likelyFinished', 'soon', 'almost', 'low'].includes(p.status));

  // Gas tracking: days left = remaining kg / (kg per day). Daily use is user-measured, never fixed.
  const remainingKg = (gas.capacity * gas.currentLevel) / 100;
  const gasDaily = gas.dailyUse;
  const gasDays = gasDaily > 0 ? remainingKg / gasDaily : null;

  const [draft, setDraft] = useState({ capacity: String(gas.capacity), startLevel: String(gas.startLevel), currentLevel: String(gas.currentLevel), dailyUse: String(gas.dailyUse) });
  const saveGas = () => {
    const c = Number(draft.capacity), s = Number(draft.startLevel), cur = Number(draft.currentLevel), d = Number(draft.dailyUse);
    if ([c, s, cur, d].some(n => !Number.isFinite(n) || n < 0) || c <= 0 || cur > 100 || s > 100) { toast(t('invalidQty')); return; }
    setGas({ capacity: c, startLevel: s, currentLevel: cur, dailyUse: d });
    toast(t('saveGas') + ' ✓');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{t('predictions')}</h1>
          <p className="text-sm text-slate-500 mt-1 flex items-center gap-1"><Info size={14} /> {t('formula')}</p>
        </div>
        <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold w-fit">
          <button onClick={() => setFilter('all')} className={`px-3 py-1.5 rounded-lg ${filter === 'all' ? 'bg-white dark:bg-slate-700 shadow' : 'text-slate-500'}`}>{t('allCategories')}</button>
          <button onClick={() => setFilter('urgent')} className={`px-3 py-1.5 rounded-lg ${filter === 'urgent' ? 'bg-white dark:bg-slate-700 shadow' : 'text-slate-500'}`}>{t('lowStock')}+</button>
        </div>
      </div>

      {items.length === 0 ? <EmptyState icon="🔮" title={t('noItems')} hint={t('noItemsHint')} /> : (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden">
          <div className="hidden md:grid grid-cols-12 gap-3 px-5 py-3 text-xs font-bold uppercase text-slate-500 bg-slate-50 dark:bg-slate-800/60">
            <div className="col-span-3">{t('itemName')}</div><div className="col-span-2">{t('status')}</div><div className="col-span-2">{t('daysRemaining')}</div>
            <div className="col-span-2">{t('dailyConsumption')}</div><div className="col-span-3">{t('progress')}</div>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.map(p => {
              const effective = effectiveDailyConsumption(p.item, config);
              const hasEst = effective > 0;
              const pct = p.daysRemaining === null ? 0 : Math.min(100, (p.daysRemaining / 14) * 100);
              return (
                <li key={p.item.id} className="grid grid-cols-2 md:grid-cols-12 gap-3 px-5 py-4 items-center">
                  <div className="col-span-2 md:col-span-3 flex items-center gap-3 min-w-0">
                    <span className="text-2xl">{p.item.icon}</span>
                    <div className="min-w-0">
                      <p className="font-bold truncate">{p.item.name}</p>
                      <p className="text-xs text-slate-500">{fmtQty(p.item.quantity)} {p.item.unit}</p>
                    </div>
                  </div>
                  <div className="col-span-1 md:col-span-2"><span className={`text-[11px] font-bold px-2 py-1 rounded-full ${statusBadgeClass(p.status)}`}>{p.statusLabel}</span></div>
                  <div className="col-span-1 md:col-span-2 text-sm font-semibold">{p.daysRemaining === null ? '—' : `${p.daysRemaining.toFixed(1)} ${t('days')}`}</div>
                  <div className="col-span-1 md:col-span-2 text-xs text-slate-500">
                    {hasEst ? (
                      <div>
                        <p>{fmtQty(effective)} {p.item.unit}/day</p>
                        <input type="number" step="any" min="0" defaultValue={p.item.dailyConsumption || ''} placeholder={t('dailyConsumption')}
                          className="mt-1 w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1 text-xs"
                          onBlur={e => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0) updateItem(p.item.id, { dailyConsumption: n }); }} />
                      </div>
                    ) : (
                      <input type="number" step="any" min="0" placeholder={t('editConsumption')} className="w-28 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1 text-xs"
                        onBlur={e => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0) updateItem(p.item.id, { dailyConsumption: n }); }} />
                    )}
                  </div>
                  <div className="col-span-2 md:col-span-3">
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div className={`h-full ${statusColor(p.status)}`} style={{ width: `${pct}%` }} /></div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">{p.message}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm">
          <p className="font-bold flex items-center gap-2 mb-1"><Flame className="text-orange-500" size={18} />{t('gasTracking')}</p>
          <p className="text-xs text-slate-500 mb-4">{t('gasNote')}</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('cylinderCapacity')}><input className={inputCls} type="number" step="any" value={draft.capacity} onChange={e => setDraft({ ...draft, capacity: e.target.value })} /></Field>
            <Field label={t('startingLevel')}><input className={inputCls} type="number" min={0} max={100} value={draft.startLevel} onChange={e => setDraft({ ...draft, startLevel: e.target.value })} /></Field>
            <Field label={t('currentLevel')}><input className={inputCls} type="number" min={0} max={100} value={draft.currentLevel} onChange={e => setDraft({ ...draft, currentLevel: e.target.value })} /></Field>
            <Field label={`${t('dailyConsumption')} (kg)`}><input className={inputCls} type="number" step="any" min={0} value={draft.dailyUse} onChange={e => setDraft({ ...draft, dailyUse: e.target.value })} /></Field>
          </div>
          <div className="mt-4 rounded-2xl bg-gradient-to-r from-sky-50 to-blue-100 dark:from-slate-800 dark:to-slate-800 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">{t('estDaysGas')}</p>
              <p className="text-2xl font-extrabold">{gasDays === null ? t('noData') : `${gasDays.toFixed(1)} ${t('days')}`}</p>
              <p className="text-xs text-slate-500">{fmtQty(remainingKg)} kg</p>
            </div>
            <div className="w-16 h-24 rounded-2xl border-4 border-slate-400 relative overflow-hidden bg-white">
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-blue-500 to-sky-300 transition-all" style={{ height: `${gas.currentLevel}%` }} />
            </div>
          </div>
          <button className={`${btnPrimary} mt-4 w-full`} onClick={saveGas}><Save size={16} />{t('saveGas')}</button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm">
          <p className="font-bold mb-1">{t('applyEstimates')}</p>
          <p className="text-xs text-slate-500 mb-4">{config.mode === 'household' ? `${t('familyMembers')}: ${config.familyMembers} · ${t('consumptionLevel')}: ${config.consumptionLevel}` : `${t('dailyCustomers')}: ${config.dailyCustomers}`}</p>
          <div className="grid grid-cols-2 gap-3">
            {config.mode === 'household' ? (
              <Field label={t('familyMembers')}><input className={inputCls} type="number" min={1} value={config.familyMembers} onChange={e => setConfig({ familyMembers: Math.max(1, Number(e.target.value) || 1) })} /></Field>
            ) : (
              <Field label={t('dailyCustomers')}><input className={inputCls} type="number" min={1} value={config.dailyCustomers} onChange={e => setConfig({ dailyCustomers: Math.max(1, Number(e.target.value) || 1) })} /></Field>
            )}
            <Field label={t('lowStockThreshold')}><input className={inputCls} type="number" min={1} value={config.lowStockDays} onChange={e => setConfig({ lowStockDays: Math.max(1, Number(e.target.value) || 1) })} /></Field>
          </div>
          <p className="text-xs text-slate-500 mt-3">{historyList.size()} {t('historyList')}</p>
        </div>
      </div>
    </div>
  );
}
