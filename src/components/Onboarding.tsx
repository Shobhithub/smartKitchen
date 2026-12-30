import { useState } from 'react';
import { motion } from 'framer-motion';
import { Home, UtensilsCrossed, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';
import { Field, inputCls, btnPrimary, btnGhost } from './ui';
import type { AppConfig, ConsumptionLevel, RestaurantType, Mode } from '../types';
import { RESTAURANT_CATEGORIES } from '../lib/seed';

const RTYPES: RestaurantType[] = ['Restaurant', 'Hotel', 'Café', 'Bakery', 'Catering Service', 'Other'];

export default function Onboarding() {
  const { completeOnboarding, config, setConfig } = useApp();
  const t = useT();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [mode, setMode] = useState<Mode>('household');
  const [members, setMembers] = useState(4);
  const [level, setLevel] = useState<ConsumptionLevel>('medium');
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [rName, setRName] = useState('');
  const [rType, setRType] = useState<RestaurantType>('Restaurant');
  const [customers, setCustomers] = useState(100);
  const [schedules, setSchedules] = useState<string[]>(['Breakfast', 'Lunch', 'Dinner']);
  const [error, setError] = useState('');

  const toggleSchedule = (s: string) => setSchedules(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  const finish = () => {
    if (mode === 'household') {
      if (!Number.isFinite(members) || members < 1 || members > 30) { setError(t('invalidQty')); return; }
      completeOnboarding({ mode, familyMembers: members, consumptionLevel: level });
    } else {
      if (!Number.isFinite(customers) || customers < 1) { setError(t('invalidQty')); return; }
      completeOnboarding({ mode, restaurantName: rName.trim(), restaurantType: rType, dailyCustomers: customers, schedules });
    }
  };

  const langToggle = () => setConfig({ language: config.language === 'en' ? 'hi' : 'en' });

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-100 dark:from-slate-950 dark:via-slate-900 dark:to-emerald-950 flex items-center justify-center p-4">
      <div className="absolute top-4 right-4">
        <button onClick={langToggle} className="px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-800 text-xs font-bold text-indigo-700 dark:text-indigo-200 shadow">{config.language === 'en' ? 'हिन्दी' : 'English'}</button>
      </div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur rounded-3xl shadow-2xl p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="text-6xl mb-2">🥗</div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{t('appName')}</h1>
          <p className="text-sm text-slate-500 mt-1">{t('tagline')}</p>
        </div>

        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-center text-slate-800 dark:text-white">{t('welcome')}</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {([['household', Home, t('household'), t('welcomeHouseholdDesc')], ['restaurant', UtensilsCrossed, t('restaurant'), t('welcomeRestaurantDesc')]] as const).map(([m, Icon, title, desc]) => (
                <button key={m} onClick={() => { setMode(m as Mode); setStep(1); setError(''); }}
                  className={`group text-left p-5 rounded-2xl border-2 transition hover:-translate-y-1 hover:shadow-xl ${mode === m ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'}`}>
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center mb-3 shadow"><Icon size={24} /></div>
                  <p className="font-bold text-slate-900 dark:text-white">{title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && mode === 'household' && (
          <div className="space-y-4">
            <h2 className="font-bold text-slate-800 dark:text-white">🏠 {t('household')}</h2>
            <Field label={t('familyMembers')}>
              <input type="number" min={1} max={30} className={inputCls} value={members} onChange={e => setMembers(parseInt(e.target.value, 10))} />
            </Field>
            <Field label={t('consumptionLevel')}>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as ConsumptionLevel[]).map(l => (
                  <button key={l} onClick={() => setLevel(l)} className={`py-2.5 rounded-xl text-sm font-semibold border ${level === l ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                    {l === 'low' ? t('lowLevel') : l === 'medium' ? t('mediumLevel') : t('highLevel')}
                  </button>
                ))}
              </div>
            </Field>
            <Field label={t('unit')}>
              <div className="grid grid-cols-2 gap-2">
                {(['metric', 'imperial'] as const).map(u => (
                  <button key={u} onClick={() => setUnit(u)} className={`py-2.5 rounded-xl text-sm font-semibold border ${unit === u ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                    {u === 'metric' ? 'kg / litre / ml' : 'lb / oz / cup'}
                  </button>
                ))}
              </div>
            </Field>
            <p className="text-xs text-slate-500">{t('customize')}</p>
          </div>
        )}

        {step === 1 && mode === 'restaurant' && (
          <div className="space-y-4">
            <h2 className="font-bold text-slate-800 dark:text-white">🍽️ {t('restaurant')}</h2>
            <Field label={t('restaurantName')}>
              <input className={inputCls} value={rName} onChange={e => setRName(e.target.value)} maxLength={60} />
            </Field>
            <Field label={t('restaurantType')}>
              <div className="grid grid-cols-3 gap-2">
                {RTYPES.map(rt => (
                  <button key={rt} onClick={() => setRType(rt)} className={`py-2 rounded-xl text-xs font-semibold border ${rType === rt ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>{rt}</button>
                ))}
              </div>
            </Field>
            <Field label={t('dailyCustomers')}>
              <input type="number" min={1} className={inputCls} value={customers} onChange={e => setCustomers(parseInt(e.target.value, 10))} />
            </Field>
            <Field label={t('schedules')}>
              <div className="flex flex-wrap gap-2">
                {[['Breakfast', t('breakfast')], ['Lunch', t('lunch')], ['Dinner', t('dinner')], ['Other', t('other')]].map(([k, label]) => (
                  <button key={k} onClick={() => toggleSchedule(k)} className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1 ${schedules.includes(k) ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                    {schedules.includes(k) && <Check size={12} />}{label}
                  </button>
                ))}
              </div>
            </Field>
            <p className="text-xs text-slate-500">{t('customize')} · {RESTAURANT_CATEGORIES.length} categories</p>
          </div>
        )}

        {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

        {step > 0 && (
          <div className="flex justify-between gap-3 mt-6">
            <button className={btnGhost} onClick={() => setStep(0)}><ArrowLeft size={16} />{t('back')}</button>
            <button className={btnPrimary} onClick={finish}>{t('start')} <ArrowRight size={16} /></button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
