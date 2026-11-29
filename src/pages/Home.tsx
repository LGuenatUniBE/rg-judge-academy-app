import { useEffect, useMemo, useState } from 'react';
import { t } from '../i18n/i18n';
import { LangSwitch } from '../ui/LangSwitch';
import { Link } from 'react-router-dom';
import { useContent } from '../content/store';
import { Bar, Card, Page } from '../ui/kit';
import { allCardStates, isDue } from '../learning/srs';
import { allAttempts, allSessions, getSettings, type Settings } from '../storage/progress';
import { kvGet } from '../storage/db';
import { dayKey, streak } from '../learning/mastery';
import type { CardState, SessionLog } from '../storage/db';
import { Icon, type IconName } from '../ui/icons';

export function Home() {
  const c = useContent();
  const [cards, setCards] = useState<CardState[]>([]);
  const [sessions, setSessions] = useState<SessionLog[]>([]);
  const [days, setDays] = useState<number[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [errors, setErrors] = useState(0);
  useEffect(() => {
    allCardStates().then((s) => { setCards(s); setErrors(s.filter((x) => x.inErrorDeck).length); });
    allSessions().then(setSessions);
    kvGet<number[]>('activeDays', []).then(setDays);
    getSettings().then(setSettings);
    allAttempts();
  }, []);
  const due = cards.filter((s) => isDue(s)).length;
  const today = dayKey(Date.now());
  const todaySec = sessions.filter((s) => dayKey(s.start) === today).reduce((a, s) => a + (s.seconds ?? 0), 0);
  const goal = (settings?.dailyGoal ?? 10) * 60;
  const st = useMemo(() => streak(new Set(days)), [days]);
  const hour = new Date().getHours();
  return (
    <Page title={hour < 18 ? t('Bonjour') : t('Bonsoir')} subtitle={t('Code de pointage GR 2025-2028 · version du 1er avril 2025')} actions={<div className="head-actions"><LangSwitch /><img src={`${import.meta.env.BASE_URL}logo-small.png`} alt="RG Judge Academy" className="head-logo" /></div>}>
      <Link to="/jour" className="card hero clickable">
        <span className="eyebrow">{t('Mon entraînement du jour')}</span>
        <h2>{todaySec >= goal ? t('Objectif atteint ✓') : t('{n} min pour ton objectif', { n: Math.max(1, Math.round((goal - todaySec) / 60)) })}</h2>
        <Bar value={todaySec / goal} label={t('Objectif quotidien')} />
        <p className="small">{t('{due} carte(s) à revoir · {errors} erreur(s) à retravailler · série de {st} jour(s)', { due, errors, st })}</p>
      </Link>
      <div className="tiles">
        <Tile to="/simulateur" icon="simulator" title={t('Simulateur')} sub={t('Juger un enchaînement fictif')} />
        <Tile to="/bibliotheque" icon="library" title={t('Bibliothèque')} sub={t('Règles, tableaux, texte officiel')} />
        <Tile to="/reviser" icon="review" title={t('Flashcards')} sub={t('{n} à revoir', { n: due })} />
        <Tile to="/reviser?tab=errors" icon="errors" title={t('Mes erreurs')} sub={t('{n} question(s)', { n: errors })} />
        <Tile to="/bibliotheque?tab=fav" icon="favorites" title={t('Favoris')} sub={t('Règles et éléments')} />
        <Tile to="/parametres" icon="settings" title={t('Paramètres')} sub={t('PDF, sauvegarde, thème, langue')} />
      </div>
      <Card className="slim">
        <p className="small">{t('Source :')} {c.meta.title}, {c.meta.publication}{c.meta.validFrom ? `, ${t('valable dès le {d}', { d: c.meta.validFrom })}` : ''}. {t('Contenu')} v{c.meta.contentVersion.slice(0, 8)}.</p>
        <p className="tiny muted">{t('Outil d’étude non officiel, sans lien avec la FIG, fourni sans garantie. Seul le Code officiel fait foi.')} <Link to="/parametres">{t('Avertissement complet')}</Link> · <Link to="/couverture">{t('Matrice de couverture')}</Link></p>
      </Card>
    </Page>
  );
}

const Tile = ({ to, icon, title, sub }: { to: string; icon: IconName; title: string; sub: string }) => (
  <Link to={to} className="tile"><span className="tile-icon"><Icon name={icon} size={28} /></span><b>{title}</b><span className="tiny muted">{sub}</span></Link>
);
