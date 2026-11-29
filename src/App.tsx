import { useEffect, useState } from 'react';
import { getLang, onLangChange, t } from './i18n/i18n';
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
import { Icon, type IconName } from './ui/icons';
import { DisclaimerGate } from './ui/Disclaimer';

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Accueil', icon: 'home' },
  { to: '/apprendre', label: 'Apprendre', icon: 'learn' },
  { to: '/reviser', label: 'Réviser', icon: 'review' },
  { to: '/tests', label: 'Tests', icon: 'tests' },
  { to: '/progression', label: 'Progression', icon: 'progress' },
];

function TabBar() {
  const { pathname } = useLocation();
  const active = (to: string) => (to === '/' ? pathname === '/' || pathname.startsWith('/jour') : pathname.startsWith(to) || (to === '/apprendre' && pathname.startsWith('/lecon')));
  return (
    <nav className="tabbar" aria-label={t('Navigation principale')}>
      {TABS.map((x) => (
        <NavLink key={x.to} to={x.to} className={active(x.to) ? 'tab active' : 'tab'} aria-current={active(x.to) ? 'page' : undefined}>
          <Icon name={x.icon} size={26} />
          <span>{t(x.label)}</span>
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
  // Changing the language re-mounts the whole tree, so every screen and the content bundle follow the new language.
  const [lang, setLangState] = useState(getLang());
  useEffect(() => { document.documentElement.lang = lang; return onLangChange(setLangState); }, [lang]);
  useEffect(() => {
    getSettings().then(applyTheme);
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const f = () => getSettings().then(applyTheme);
    mq?.addEventListener?.('change', f);
    return () => mq?.removeEventListener?.('change', f);
  }, []);
  return (
    <HashRouter key={lang}>
      <ContentProvider lang={lang}>
        <ScrollTop />
        <DisclaimerGate />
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
