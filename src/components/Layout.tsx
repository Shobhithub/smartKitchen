import React from 'react';
import { motion } from 'framer-motion';
import { LayoutDashboard, Package, Sparkles, ShoppingCart, History, BarChart3, Binary, Settings as SettingsIcon, Languages, Undo2, Redo2, Moon, Sun, ChefHat, Menu } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useT } from '../i18n/useT';

export type PageId = 'dashboard' | 'inventory' | 'predictions' | 'shopping' | 'history' | 'analytics' | 'dsa' | 'recipes' | 'settings';

export default function Layout({ page, onNavigate, children }: { page: PageId; onNavigate: (p: PageId) => void; children: React.ReactNode }) {
  const { config, setConfig, undo, redo, canUndo, canRedo, undoLabel, shopping, predictions } = useApp();
  const t = useT();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const nav: { id: PageId; label: string; icon: React.ReactNode; show?: boolean }[] = [
    { id: 'dashboard', label: t('dashboard'), icon: <LayoutDashboard size={18} /> },
    { id: 'inventory', label: t('inventory'), icon: <Package size={18} /> },
    { id: 'predictions', label: t('predictions'), icon: <Sparkles size={18} /> },
    { id: 'shopping', label: t('shopping'), icon: <ShoppingCart size={18} /> },
    { id: 'history', label: t('history'), icon: <History size={18} /> },
    { id: 'analytics', label: t('analytics'), icon: <BarChart3 size={18} /> },
    { id: 'recipes', label: t('recipes'), icon: <ChefHat size={18} />, show: config.mode === 'restaurant' },
    { id: 'dsa', label: t('dsa'), icon: <Binary size={18} /> },
    { id: 'settings', label: t('settings'), icon: <SettingsIcon size={18} /> },
  ];
  const visible = nav.filter(n => n.show !== false);
  const urgentCount = predictions.filter(p => ['out', 'likelyFinished', 'soon', 'almost'].includes(p.status)).length;

  const toggleLang = () => setConfig({ language: config.language === 'en' ? 'hi' : 'en' });
  const toggleTheme = () => setConfig({ theme: config.theme === 'dark' ? 'light' : 'dark' });

  const NavButtons = ({ onPick }: { onPick?: () => void }) => (
    <nav className="flex flex-col gap-1">
      {visible.map(n => {
        const active = page === n.id;
        return (
          <button key={n.id} onClick={() => { onNavigate(n.id); onPick?.(); }}
            className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition text-left ${active ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
            {n.icon}<span className="flex-1">{n.label}</span>
            {n.id === 'shopping' && shopping.length > 0 && <span className={`text-[10px] px-2 py-0.5 rounded-full ${active ? 'bg-white/20' : 'bg-red-500 text-white'}`}>{shopping.length}</span>}
            {n.id === 'predictions' && urgentCount > 0 && <span className={`text-[10px] px-2 py-0.5 rounded-full ${active ? 'bg-white/20' : 'bg-orange-500 text-white'}`}>{urgentCount}</span>}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-6 p-5 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white text-xl shadow-md">🥗</div>
          <div>
            <p className="font-extrabold leading-tight">{t('appName')}</p>
            <p className="text-[11px] text-slate-500">{config.mode === 'household' ? t('householdMode') : t('restaurantMode')}</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto"><NavButtons /></div>
        <p className="text-[11px] text-slate-400">{t('tagline')}</p>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 px-4 py-3">
            <button className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setMobileOpen(true)} aria-label="menu"><Menu size={20} /></button>
            <div className="lg:hidden w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-sm">🥗</div>
            <div className="flex-1" />
            <div className="hidden sm:flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
              <button onClick={() => setConfig({ mode: 'household' })} className={`px-3 py-1.5 rounded-lg ${config.mode === 'household' ? 'bg-white dark:bg-slate-700 shadow text-emerald-700 dark:text-emerald-300' : 'text-slate-500'}`}>🏠 {t('household')}</button>
              <button onClick={() => setConfig({ mode: 'restaurant' })} className={`px-3 py-1.5 rounded-lg ${config.mode === 'restaurant' ? 'bg-white dark:bg-slate-700 shadow text-emerald-700 dark:text-emerald-300' : 'text-slate-500'}`}>🍽️ {t('restaurant')}</button>
            </div>
            <button onClick={undo} disabled={!canUndo} title={canUndo ? `${t('undo')}: ${undoLabel}` : t('undo')} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><Undo2 size={18} /></button>
            <button onClick={redo} disabled={!canRedo} title={t('redo')} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><Redo2 size={18} /></button>
            <button onClick={toggleLang} title={t('language')} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-200 text-xs font-bold hover:opacity-80">
              <Languages size={16} />{config.language === 'en' ? 'हिन्दी' : 'English'}
            </button>
            <button onClick={toggleTheme} title={t('theme')} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">{config.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-28 lg:pb-8 max-w-7xl w-full mx-auto">
          <motion.div key={page} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            {children}
          </motion.div>
        </main>

        {/* Mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 px-1 py-1.5">
          {[visible[0], visible[1], visible[2], visible[3], visible[4]].map(n => (
            <button key={n.id} onClick={() => onNavigate(n.id)} className={`flex flex-col items-center gap-0.5 py-1 text-[10px] font-semibold ${page === n.id ? 'text-emerald-600' : 'text-slate-500'}`}>
              {n.icon}<span className="truncate max-w-full">{n.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50" onClick={() => setMobileOpen(false)}>
          <div className="absolute left-0 top-0 bottom-0 w-72 bg-white dark:bg-slate-900 p-5 overflow-y-auto" onClick={e => e.stopPropagation()}>
            <p className="font-extrabold mb-4">{t('appName')}</p>
            <NavButtons onPick={() => setMobileOpen(false)} />
            <div className="mt-6 flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
              <button onClick={() => setConfig({ mode: 'household' })} className={`flex-1 px-3 py-2 rounded-lg ${config.mode === 'household' ? 'bg-white dark:bg-slate-700 shadow' : 'text-slate-500'}`}>🏠 {t('household')}</button>
              <button onClick={() => setConfig({ mode: 'restaurant' })} className={`flex-1 px-3 py-2 rounded-lg ${config.mode === 'restaurant' ? 'bg-white dark:bg-slate-700 shadow' : 'text-slate-500'}`}>🍽️ {t('restaurant')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
