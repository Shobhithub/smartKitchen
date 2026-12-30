import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Package, CheckCircle2, AlertTriangle, Hourglass, XCircle, ShoppingBag, Flame, Clock, Sparkles, ArrowRight } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';
import { consumedToday, dailySeries } from '../lib/analytics';
import { statusBadgeClass } from '../lib/prediction';
import { fmtDate, fmtQty } from '../lib/storage';
import { EmptyState, btnGhost } from '../components/ui';
import type { PageId } from '../components/Layout';
import type { Prediction } from '../types';

const URGENT: Prediction['status'][] = ['out', 'likelyFinished', 'soon', 'almost', 'low'];

export default function Dashboard({ onNavigate }: { onNavigate: (p: PageId, o?: { category?: string }) => void }) {
  const { items, predictions, history, config, shopping, shoppingQueue } = useApp();
  const t = useT();

  const stats = useMemo(() => {
    const c = { total: items.length, available: 0, low: 0, almost: 0, out: 0 };
    predictions.forEach(p => {
      if (p.status === 'sufficient' || p.status === 'low' || p.status === 'almost' || p.status === 'soon') c.available++;
      if (p.status === 'low') c.low++;
      if (p.status === 'almost' || p.status === 'soon') c.almost++;
      if (p.status === 'out' || p.status === 'likelyFinished') c.out++;
    });
    return c;
  }, [predictions, items]);

  const restock = predictions.filter(p => URGENT.includes(p.status));
  const toPurchase = predictions.filter(p => URGENT.includes(p.status) || p.status === 'likelyFinished');
  const expense = toPurchase.reduce((s, p) => s + (p.item.reorderQty || 0) * (p.item.price || 0), 0);
  const cartTotal = shopping.reduce((s, e) => s + e.qty * e.price, 0);
  const in3 = predictions.filter(p => p.daysRemaining !== null && p.daysRemaining <= 3 && p.status !== 'out');
  const in7 = predictions.filter(p => p.daysRemaining !== null && p.daysRemaining > 3 && p.daysRemaining <= 7);
  const todays = consumedToday(history);
  const series = useMemo(() => dailySeries(history, 14), [history]);
  const recent = [...items].sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()).slice(0, 5);
  const nextUp = shoppingQueue.front();

  if (items.length === 0) {
    return <EmptyState icon="🧺" title={t('noItems')} hint={t('noItemsHint')} />;
  }

  const cards = [
    { label: t('totalItems'), value: stats.total, icon: Package, grad: 'from-sky-500 to-blue-600' },
    { label: t('available'), value: stats.available, icon: CheckCircle2, grad: 'from-emerald-500 to-teal-600' },
    { label: t('lowStock'), value: stats.low, icon: AlertTriangle, grad: 'from-yellow-400 to-amber-500' },
    { label: t('almostFinished'), value: stats.almost, icon: Hourglass, grad: 'from-orange-400 to-orange-600' },
    { label: t('outOfStock'), value: stats.out, icon: XCircle, grad: 'from-red-500 to-rose-600' },
    { label: t('toPurchase'), value: toPurchase.length, icon: ShoppingBag, grad: 'from-violet-500 to-purple-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-sm text-slate-500">{new Date().toLocaleDateString(config.language === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            {config.mode === 'restaurant' && config.restaurantName ? config.restaurantName : t('dashboard')}
          </h1>
        </div>
        {nextUp && <p className="text-xs text-slate-500">{t('shoppingQueue')}: <b>{items.find(i => i.id === nextUp.itemId)?.name}</b></p>}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {cards.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
            className={`relative overflow-hidden rounded-2xl p-4 text-white bg-gradient-to-br ${c.grad} shadow-lg`}>
            <c.icon className="absolute -right-2 -bottom-2 opacity-20" size={64} />
            <p className="text-xs font-semibold opacity-90">{c.label}</p>
            <p className="text-3xl font-extrabold mt-1">{c.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-xs font-semibold text-slate-500">{t('todaysConsumption')}</p>
              <p className="text-2xl font-extrabold">{fmtQty(todays)} <span className="text-sm font-medium text-slate-500">{t('units')}</span></p>
            </div>
            <Flame className="text-orange-500" />
          </div>
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.5} /><stop offset="100%" stopColor="#10b981" stopOpacity={0} /></linearGradient>
                </defs>
                <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={3} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="qty" stroke="#10b981" fill="url(#g1)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-3xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold opacity-70">{t('estExpenses')}</p>
            <p className="text-3xl font-extrabold mt-1">₹{Math.round(expense).toLocaleString('en-IN')}</p>
            <p className="text-xs opacity-70 mt-1">{t('totalEstimate')}: ₹{Math.round(cartTotal).toLocaleString('en-IN')}</p>
          </div>
          <button onClick={() => onNavigate('shopping')} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold bg-white/10 hover:bg-white/20 rounded-xl px-3 py-2 w-fit">{t('viewShopping')} <ArrowRight size={16} /></button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <ListCard title={t('finish3')} icon={<Clock size={16} />} empty={t('noResults')} rows={in3} t={t} />
        <ListCard title={t('finish7')} icon={<Clock size={16} />} empty={t('noResults')} rows={in7} t={t} />
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm">
          <p className="font-bold mb-3 flex items-center gap-2"><Sparkles size={16} className="text-emerald-500" />{t('recentlyUpdated')}</p>
          <ul className="space-y-2">
            {recent.map(it => (
              <li key={it.id} className="flex items-center gap-3 text-sm">
                <span className="text-xl">{it.icon}</span>
                <span className="flex-1 truncate font-medium">{it.name}</span>
                <span className="text-xs text-slate-400">{fmtDate(it.lastUpdated)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <p className="font-bold flex items-center gap-2"><ShoppingBag size={16} className="text-violet-500" />{t('smartRestock')}</p>
          <button className={btnGhost} onClick={() => onNavigate('shopping')}>{t('viewAll')}</button>
        </div>
        {restock.length === 0 ? (
          <p className="text-sm text-slate-500">🎉 {t('noNotifications')}</p>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-2">
            {restock.slice(0, 6).map(p => (
              <button key={p.item.id} onClick={() => onNavigate('inventory', { category: p.item.category })}
                className="flex items-center gap-3 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-emerald-300 text-left">
                <span className="text-2xl">{p.item.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{p.item.name}</p>
                  <p className="text-xs text-slate-500 truncate">{p.message}</p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${statusBadgeClass(p.status)}`}>{p.statusLabel}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ListCard({ title, icon, empty, rows, t }: { title: string; icon: React.ReactNode; empty: string; rows: Prediction[]; t: (k: string) => string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm">
      <p className="font-bold mb-3 flex items-center gap-2">{icon}{title}</p>
      {rows.length === 0 ? <p className="text-sm text-slate-500">{empty}</p> : (
        <ul className="space-y-3">
          {rows.slice(0, 5).map(p => (
            <li key={p.item.id}>
              <div className="flex justify-between text-sm"><span className="font-semibold">{p.item.icon} {p.item.name}</span><span className="text-xs text-slate-500">{Math.ceil(p.daysRemaining ?? 0)} {t('daysShort')}</span></div>
              <div className="h-1.5 mt-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div className="h-full bg-gradient-to-r from-orange-400 to-red-500" style={{ width: `${Math.min(100, ((p.daysRemaining ?? 0) / 7) * 100)}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
