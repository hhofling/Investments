import { useEffect, useState } from 'react';
import { useHousehold } from './store';
import { ConfirmProvider } from './components/Confirm';
import { Assistant } from './components/Assistant';
import { Overview } from './pages/Overview';
import { Balance } from './pages/Balance';
import { Assets } from './pages/Assets';
import { Liabilities } from './pages/Liabilities';
import { Investments } from './pages/Investments';
import { Goals } from './pages/Goals';
import { Budget } from './pages/Budget';
import { IncomeStatementPage } from './pages/IncomeStatement';
import { Settings } from './pages/Settings';

export type Page = 'overview' | 'balance' | 'income' | 'budget' | 'assets' | 'liabilities' | 'investments' | 'goals' | 'settings';

const NAV: { id: Page; label: string; icon: string }[] = [
  { id: 'overview', label: 'Översikt', icon: '📊' },
  { id: 'balance', label: 'Balansräkning', icon: '⚖️' },
  { id: 'income', label: 'Resultaträkning', icon: '🧾' },
  { id: 'budget', label: 'Intäkter & kostnader', icon: '💰' },
  { id: 'assets', label: 'Tillgångar', icon: '🏠' },
  { id: 'liabilities', label: 'Skulder', icon: '💳' },
  { id: 'investments', label: 'Investeringar', icon: '📈' },
  { id: 'goals', label: 'Mål', icon: '🎯' },
  { id: 'settings', label: 'Inställningar', icon: '⚙️' },
];

export default function App() {
  const [h, setH, status] = useHousehold();
  const [page, setPage] = useState<Page>(() => (location.hash.slice(1) as Page) || 'overview');
  useEffect(() => {
    const onHash = () => setPage((location.hash.slice(1) as Page) || 'overview');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const go = (p: Page) => {
    setPage(p);
    history.pushState(null, '', `#${p}`);
    window.scrollTo(0, 0);
  };
  const current = NAV.find((n) => n.id === page) ?? NAV[0];

  return (
    <ConfirmProvider>
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          {h.name}
          <span className={`sync ${status}`} title={status === 'cloud' ? 'Synkas till ditt konto' : status === 'local' ? 'Sparas i webbläsaren' : ''}>
            {status === 'cloud' ? '☁ Synkat' : status === 'saving' ? 'Sparar …' : status === 'error' ? 'Offline' : status === 'local' ? 'Lokalt' : ''}
          </span>
        </div>
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={n.id === current.id ? 'active' : ''} onClick={() => go(n.id)}>
              <span aria-hidden>{n.icon}</span> {n.label}
            </button>
          ))}
        </nav>
      </aside>
      <main>
        <h1>{current.label}</h1>
        {current.id === 'overview' && <Overview h={h} go={go} />}
        {current.id === 'balance' && <Balance h={h} setH={setH} />}
        {current.id === 'income' && <IncomeStatementPage h={h} go={go} />}
        {current.id === 'budget' && <Budget h={h} setH={setH} />}
        {current.id === 'assets' && <Assets h={h} setH={setH} />}
        {current.id === 'liabilities' && <Liabilities h={h} setH={setH} />}
        {current.id === 'investments' && <Investments h={h} setH={setH} />}
        {current.id === 'goals' && <Goals h={h} setH={setH} />}
        {current.id === 'settings' && <Settings h={h} setH={setH} status={status} />}
      </main>
      <Assistant h={h} setH={setH} />
    </div>
    </ConfirmProvider>
  );
}
