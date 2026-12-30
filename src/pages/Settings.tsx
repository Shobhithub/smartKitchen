import { useRef, useState } from 'react';
import { Download, Upload, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';
import { Field, inputCls, btnPrimary, btnGhost, btnDanger, Confirm } from '../components/ui';
import { useToast } from '../hooks/useToast';
import type { ConsumptionLevel, RestaurantType } from '../types';

const RTYPES: RestaurantType[] = ['Restaurant', 'Hotel', 'Café', 'Bakery', 'Catering Service', 'Other'];

export default function Settings() {
  const { config, setConfig, switchMode, exportData, importData, resetAll } = useApp();
  const t = useT();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [err, setErr] = useState('');

  const numSet = (key: 'familyMembers' | 'dailyCustomers' | 'lowStockDays' | 'almostDays', v: string, min = 1) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < min) { setErr(t('invalidQty')); return; }
    setErr(''); setConfig({ [key]: n });
  };

  const download = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `smart-kitchen-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click(); URL.revokeObjectURL(url);
    toast(t('exported'));
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const text = await f.text();
    if (importData(text)) toast(t('imported')); else setErr(t('invalidQty'));
  };

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-100 dark:border-slate-800 shadow-sm">
      <h2 className="font-bold text-lg mb-4">{title}</h2>
      {children}
    </section>
  );

  const Seg = <T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) => (
    <div className="flex flex-wrap gap-2">
      {options.map(([v, label]) => (
        <button key={v} onClick={() => onChange(v)} className={`px-4 py-2 rounded-xl text-sm font-semibold border ${value === v ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{label}</button>
      ))}
    </div>
  );

  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="text-2xl font-extrabold">{t('settings')}</h1>
      {err && <p className="text-sm text-red-600">{err}</p>}

      <Section title={t('switchMode')}>
        <Seg value={config.mode} onChange={m => switchMode(m)} options={[['household', `🏠 ${t('household')}`], ['restaurant', `🍽️ ${t('restaurant')}`]]} />
      </Section>

      <Section title={t('language')}>
        <Seg value={config.language} onChange={l => setConfig({ language: l })} options={[['en', 'English'], ['hi', 'हिन्दी']]} />
      </Section>

      <Section title={t('theme')}>
        <Seg value={config.theme} onChange={th => setConfig({ theme: th })} options={[['light', `☀️ ${t('light')}`], ['dark', `🌙 ${t('dark')}`]]} />
      </Section>

      {config.mode === 'household' ? (
        <Section title={t('household')}>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label={t('familyMembers')}><input className={inputCls} type="number" min={1} defaultValue={config.familyMembers} onBlur={e => numSet('familyMembers', e.target.value)} /></Field>
            <Field label={t('consumptionLevel')}>
              <Seg<ConsumptionLevel> value={config.consumptionLevel} onChange={v => setConfig({ consumptionLevel: v })} options={[['low', t('lowLevel')], ['medium', t('mediumLevel')], ['high', t('highLevel')]]} />
            </Field>
          </div>
          <p className="text-xs text-slate-500 mt-3">{t('customize')}</p>
        </Section>
      ) : (
        <Section title={t('restaurant')}>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label={t('restaurantName')}><input className={inputCls} defaultValue={config.restaurantName} onBlur={e => setConfig({ restaurantName: e.target.value.trim() })} /></Field>
            <Field label={t('dailyCustomers')}><input className={inputCls} type="number" min={1} defaultValue={config.dailyCustomers} onBlur={e => numSet('dailyCustomers', e.target.value)} /></Field>
          </div>
          <div className="mt-4"><Field label={t('restaurantType')}>
            <select className={inputCls} value={config.restaurantType} onChange={e => setConfig({ restaurantType: e.target.value as RestaurantType })}>
              {RTYPES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field></div>
          <div className="mt-4"><p className="text-xs font-semibold text-slate-500 uppercase mb-2">{t('schedules')}</p>
            <div className="flex flex-wrap gap-2">
              {[['Breakfast', t('breakfast')], ['Lunch', t('lunch')], ['Dinner', t('dinner')], ['Other', t('other')]].map(([k, label]) => {
                const on = config.schedules.includes(k);
                return <button key={k} onClick={() => setConfig({ schedules: on ? config.schedules.filter(x => x !== k) : [...config.schedules, k] })} className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${on ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{label}</button>;
              })}
            </div>
          </div>
        </Section>
      )}

      <Section title={t('lowStockThreshold')}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('lowStockThreshold')}><input className={inputCls} type="number" min={1} defaultValue={config.lowStockDays} onBlur={e => numSet('lowStockDays', e.target.value)} /></Field>
          <Field label={t('almostThreshold')}><input className={inputCls} type="number" min={1} defaultValue={config.almostDays} onBlur={e => numSet('almostDays', e.target.value)} /></Field>
        </div>
      </Section>

      <Section title={t('notifications')}>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm">{t('notificationsTitle')}</span>
          <input type="checkbox" className="w-5 h-5 accent-emerald-600" checked={config.notificationsEnabled} onChange={e => setConfig({ notificationsEnabled: e.target.checked })} />
        </label>
      </Section>

      <Section title={t('dataBackup')}>
        <div className="flex flex-wrap gap-3">
          <button className={btnPrimary} onClick={download}><Download size={16} />{t('exportData')}</button>
          <button className={btnGhost} onClick={() => fileRef.current?.click()}><Upload size={16} />{t('importData')}</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={e => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      </Section>

      <Section title={t('resetData')}>
        <button className={btnDanger} onClick={() => setConfirmReset(true)}><Trash2 size={16} />{t('resetData')}</button>
        <p className="text-xs text-slate-500 mt-2"><RotateCcw size={12} className="inline" /> {t('confirmReset')}</p>
      </Section>

      <Confirm open={confirmReset} onClose={() => setConfirmReset(false)} title={t('resetData')} message={t('confirmReset')} confirmLabel={t('resetData')}
        onConfirm={() => { resetAll(); setConfig({ onboarded: false }); toast(t('resetDone')); }} />
    </div>
  );
}
