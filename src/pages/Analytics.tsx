import { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';
import { EmptyState, Field, inputCls } from '../components/ui';
import { dailySeries, weeklySeries, monthlySeries, productTotals, categoryTotals, filterEvents, purchaseEvents, CONSUMING_TYPES, startOfDay } from '../lib/analytics';
import { fmtQty } from '../lib/storage';

const COLORS = ['#10b981', '#f59e0b', '#6366f1', '#ef4444', '#06b6d4', '#ec4899', '#84cc16', '#8b5cf6', '#f97316', '#14b8a6'];

type Range = 'today' | 'week' | 'month' | 'all';

export default function Analytics() {
  const { history, items, config, predictions } = useApp();
  const t = useT();
  const [range, setRange] = useState<Range>('month');
  const [category, setCategory] = useState('all');
  const [product, setProduct] = useState('all');
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const fromMs = range === 'today' ? startOfDay() : range === 'week' ? Date.now() - 7 * 86400000 : range === 'month' ? Date.now() - 30 * 86400000 : undefined;
  const events = useMemo(() => filterEvents(history, { fromMs, itemId: product, category, items }), [history, fromMs, product, category, items]);
  const consumption = events.filter(e => CONSUMING_TYPES.includes(e.type));
  const purchases = purchaseEvents(events);

  const hasData = history.length > 0;
  const dayCount = new Set(consumption.map(e => new Date(e.timestamp).toDateString())).size;
  const insufficient = consumption.length === 0 || dayCount < 2;

  const series = period === 'daily' ? dailySeries(consumption, 14) : period === 'weekly' ? weeklySeries(consumption, 8) : monthlySeries(consumption, 6);
  const totals = productTotals(consumption);
  const most = totals.slice(0, 6);
  const least = [...totals].reverse().slice(0, 6);
  const catTotals = categoryTotals(consumption, items);
  const pie = catTotals.slice(0, 8).map(c => ({ name: c.category, value: c.qty }));

  const monthlyExpense = useMemo(() => {
    const now = new Date();
    const pts = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const cost = purchaseEvents(history).filter(e => e.timestamp.slice(0, 7) === key).reduce((s, e) => {
        const it = items.find(x => x.id === e.itemId);
        return s + e.consumedQty * (it?.price ?? 0);
      }, 0);
      pts.push({ label: d.toLocaleString('en', { month: 'short' }), cost: Math.round(cost) });
    }
    // Estimated monthly restocking expense: items currently needing restock × price × reorder qty
    const est = predictions.filter(p => ['out', 'likelyFinished', 'soon', 'almost', 'low'].includes(p.status))
      .reduce((s, p) => s + (p.item.reorderQty || 0) * (p.item.price || 0), 0);
    return { pts, est: Math.round(est) };
  }, [history, items, predictions]);

  const purchaseHistory = [...purchases].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 8);

  if (!hasData) return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">{t('analytics')}</h1>
      <EmptyState icon="📊" title={t('emptyAnalytics')} hint={t('noItemsHint')} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">{t('analytics')}</h1>
          <p className="text-sm text-slate-500">{config.mode === 'household' ? t('household') : t('restaurant')}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full lg:w-auto lg:min-w-[640px]">
          <Field label={t('dateRange')}>
            <select className={inputCls} value={range} onChange={e => setRange(e.target.value as Range)}>
              <option value="today">{t('today')}</option><option value="week">{t('thisWeek')}</option><option value="month">{t('thisMonth')}</option><option value="all">{t('allTime')}</option>
            </select>
          </Field>
          <Field label={t('category')}>
            <select className={inputCls} value={category} onChange={e => setCategory(e.target.value)}>
              <option value="all">{t('allCategories')}</option>
              {[...new Set(items.map(i => i.category))].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label={t('product')}>
            <select className={inputCls} value={product} onChange={e => setProduct(e.target.value)}>
              <option value="all">{t('allCategories')}</option>
              {items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </Field>
          <Field label={t('mode')}>
            <select className={inputCls} value={period} onChange={e => setPeriod(e.target.value as typeof period)}>
              <option value="daily">{t('daily')}</option><option value="weekly">{t('weekly')}</option><option value="monthly">{t('monthly')}</option>
            </select>
          </Field>
        </div>
      </div>

      {insufficient && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 p-4 text-sm text-amber-800 dark:text-amber-200">
          {t('emptyAnalytics')}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4">
        <Card title={`${t('daily')} / ${t('weekly')} / ${t('monthly')} — ${t('consumption')}`} className="lg:col-span-2">
          {consumption.length === 0 ? <p className="text-sm text-slate-500 py-10 text-center">{t('emptyHistory')}</p> : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="qty" stroke="#10b981" strokeWidth={3} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card title={t('categoryWise')}>
          {pie.length === 0 ? <p className="text-sm text-slate-500 py-10 text-center">{t('emptyHistory')}</p> : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {pie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title={t('mostConsumed')}>
          <BarList rows={most} />
        </Card>
        <Card title={t('leastConsumed')}>
          <BarList rows={least} />
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title={t('monthlyExpense')}>
          <div className="flex items-end justify-between mb-3">
            <p className="text-3xl font-extrabold">₹{monthlyExpense.est.toLocaleString('en-IN')}</p>
            <p className="text-xs text-slate-500">{t('estExpenses')}</p>
          </div>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyExpense.pts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip />
                <Bar dataKey="cost" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title={t('purchaseHistory')}>
          {purchaseHistory.length === 0 ? <p className="text-sm text-slate-500 py-10 text-center">{t('emptyHistory')}</p> : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {purchaseHistory.map(e => (
                <li key={e.id} className="flex justify-between py-2">
                  <span className="font-semibold">{e.itemName}</span>
                  <span className="text-slate-500">+{fmtQty(e.consumedQty)} · {new Date(e.timestamp).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Card({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm ${className}`}>
      <p className="font-bold mb-3 flex items-center gap-2"><BarChart3 size={16} className="text-emerald-500" />{title}</p>
      {children}
    </div>
  );
}

function BarList({ rows }: { rows: { name: string; qty: number }[] }) {
  if (rows.length === 0) return <p className="text-sm text-slate-500 py-6 text-center">—</p>;
  const max = Math.max(...rows.map(r => r.qty), 1);
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.name + i}>
          <div className="flex justify-between text-sm"><span className="font-semibold">{r.name}</span><span className="text-slate-500">{fmtQty(r.qty)}</span></div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-1 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500" style={{ width: `${(r.qty / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
