import { useCallback, useEffect, useState } from 'react';
import { ToastContext } from './hooks/useToast';
import { Toast } from './components/ui';
import { useApp } from './context/AppContext';
import Layout, { type PageId } from './components/Layout';
import Onboarding from './components/Onboarding';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Predictions from './pages/Predictions';
import Shopping from './pages/Shopping';
import History from './pages/History';
import Analytics from './pages/Analytics';
import DSAInsights from './pages/DSAInsights';
import Settings from './pages/Settings';
import Recipes from './pages/Recipes';

export default function App() {
  const { config } = useApp();
  const [page, setPage] = useState<PageId>('dashboard');
  const [pendingCategory, setPendingCategory] = useState<string | null>(null);

  const [toastMsg, setToastMsg] = useState('');
  const [toastOpen, setToastOpen] = useState(false);
  const toast = useCallback((msg: string) => { setToastMsg(msg); setToastOpen(true); }, []);
  useEffect(() => { if (!toastOpen) return; const id = setTimeout(() => setToastOpen(false), 2200); return () => clearTimeout(id); }, [toastOpen, toastMsg]);

  if (!config.onboarded) return <Onboarding />;

  const navigate = (p: PageId, opts?: { category?: string }) => {
    setPendingCategory(opts?.category ?? null);
    setPage(p);
  };

  let content;
  switch (page) {
    case 'dashboard': content = <Dashboard onNavigate={navigate} />; break;
    case 'inventory': content = <Inventory initialCategory={pendingCategory} />; break;
    case 'predictions': content = <Predictions />; break;
    case 'shopping': content = <Shopping />; break;
    case 'history': content = <History />; break;
    case 'analytics': content = <Analytics />; break;
    case 'dsa': content = <DSAInsights />; break;
    case 'recipes': content = <Recipes />; break;
    case 'settings': content = <Settings />; break;
  }

  return (
    <ToastContext.Provider value={toast}>
      <Layout page={page} onNavigate={navigate}>{content}</Layout>
      <Toast msg={toastMsg} show={toastOpen} />
    </ToastContext.Provider>
  );
}
