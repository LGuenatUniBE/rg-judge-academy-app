import { useEffect, useMemo, useState } from 'react';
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
    <Page title={hour < 18 ? 'Bonjour' : 'Bonsoir'} subtitle="Code de pointage GR 2025-2028 · version du 1er avril 2025" actions={<img src={`${import.meta.env.BASE_URL}logo-small.png`} alt="RG Judge Academy" className="head-logo" />}>
      <Link to="/jour" className="card hero clickable">
        <span className="eyebrow">Mon entraînement du jour</span>
        <h2>{todaySec >= goal ? 'Objectif atteint ✓' : `${Math.max(1, Math.round((goal - todaySec) / 60))} min pour ton objectif`}</h2>
        <Bar value={todaySec / goal} label="Objectif quotidien" />
        <p className="small">{due} carte(s) à revoir · {errors} erreur(s) à retravailler · série de {st} jour{st > 1 ? 's' : ''}</p>
      </Link>
      <div className="tiles">
        <Tile to="/simulateur" icon="simulator" title="Simulateur" sub="Juger un enchaînement fictif" />
        <Tile to="/bibliotheque" icon="library" title="Bibliothèque" sub="Règles, tableaux, texte officiel" />
        <Tile to="/reviser" icon="review" title="Flashcards" sub={`${due} à revoir`} />
        <Tile to="/reviser?tab=errors" icon="errors" title="Mes erreurs" sub={`${errors} question(s)`} />
        <Tile to="/bibliotheque?tab=fav" icon="favorites" title="Favoris" sub="Règles et éléments" />
        <Tile to="/parametres" icon="settings" title="Paramètres" sub="PDF, sauvegarde, thème" />
      </div>
      <Card className="slim">
        <p className="small">Source : {c.meta.title}, {c.meta.publication}{c.meta.validFrom ? `, valable dès le ${c.meta.validFrom}` : ''}. Contenu v{c.meta.contentVersion.slice(0, 8)}.</p>
        <p className="tiny muted">Outil d’étude non officiel, sans lien avec la FIG, fourni sans garantie. Seul le Code officiel fait foi. <Link to="/parametres">Avertissement complet</Link> · <Link to="/couverture">Matrice de couverture</Link></p>
      </Card>
    </Page>
  );
}

const Tile = ({ to, icon, title, sub }: { to: string; icon: IconName; title: string; sub: string }) => (
  <Link to={to} className="tile"><span className="tile-icon"><Icon name={icon} size={28} /></span><b>{title}</b><span className="tiny muted">{sub}</span></Link>
);
