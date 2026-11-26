import { useEffect } from 'react';
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ContentProvider } from './content/store';
import { Home } from './pages/Home';
import { Learn, ModulePage } from './pages/Learn';
import { LessonPage } from './pages/LessonPage';
import { Review } from './pages/Review';
import { Placement, TestRun, Tests } from './pages/Tests';
import { Progress } from './pages/Progress';
import { Simulator } from './pages/Simulator';
import { DbPage, Library, ParagraphPage, RulePage } from './pages/Library';
import { Settings } from './pages/Settings';
import { Coverage } from './pages/Coverage';
import { Daily } from './pages/Daily';
import { getSettings } from './storage/progress';
import { applyTheme } from './ui/theme';

const TABS = [
  { to: '/', label: 'Accueil', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
  { to: '/apprendre', label: 'Apprendre', icon: 'M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4zM20 5h-4a3 3 0 0 0-3 3' },
  { to: '/reviser', label: 'Réviser', icon: 'M6 4h10a2 2 0 0 1 2 2v12H8a2 2 0 0 1-2-2zM4 8v10a2 2 0 0 0 2 2h10' },
  { to: '/tests', label: 'Tests', icon: 'M9 11l2 2 4-4M5 4h14v16H5z' },
  { to: '/progression', label: 'Progression', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
];

function TabBar() {
  const { pathname } = useLocation();
  const active = (to: string) => (to === '/' ? pathname === '/' || pathname.startsWith('/jour') : pathname.startsWith(to) || (to === '/apprendre' && pathname.startsWith('/lecon')));
  return (
    <nav className="tabbar" aria-label="Navigation principale">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} className={active(t.to) ? 'tab active' : 'tab'} aria-current={active(t.to) ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden><path d={t.icon} /></svg>
          <span>{t.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  useEffect(() => {
    getSettings().then(applyTheme);
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const f = () => getSettings().then(applyTheme);
    mq?.addEventListener?.('change', f);
    return () => mq?.removeEventListener?.('change', f);
  }, []);
  return (
    <HashRouter>
      <ContentProvider>
        <ScrollTop />
        <div className="app">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/jour" element={<Daily />} />
            <Route path="/apprendre" element={<Learn />} />
            <Route path="/apprendre/:id" element={<ModulePage />} />
            <Route path="/lecon/:id" element={<LessonPage />} />
            <Route path="/reviser" element={<Review />} />
            <Route path="/tests" element={<Tests />} />
            <Route path="/tests/run" element={<TestRun />} />
            <Route path="/tests/placement" element={<Placement />} />
            <Route path="/progression" element={<Progress />} />
            <Route path="/simulateur" element={<Simulator />} />
            <Route path="/bibliotheque" element={<Library />} />
            <Route path="/bibliotheque/r/:id" element={<RulePage />} />
            <Route path="/bibliotheque/p/:pid" element={<ParagraphPage />} />
            <Route path="/bibliotheque/db/:code" element={<DbPage />} />
            <Route path="/parametres" element={<Settings />} />
            <Route path="/couverture" element={<Coverage />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </div>
        <TabBar />
      </ContentProvider>
    </HashRouter>
  );
}
