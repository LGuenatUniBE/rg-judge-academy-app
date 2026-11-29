import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useContent } from '../content/store';
import { DbPictos } from '../ui/Picto';
import { Card, Empty, OfficialFigure, OfficialText, OriginBadge, Page, RefChip, Segmented, StatusBadge, useOfficialTexts } from '../ui/kit';
import { favorites, getNote, setNote, toggleFavorite } from '../storage/progress';
import { db } from '../storage/db';
import type { DbElement, Flashcard } from '../domain/types';

type Tab = 'rules' | 'text' | 'db' | 'glossary' | 'fav';
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function Library() {
  const c = useContent();
  const [sp, setSp] = useSearchParams();
  const prefix = sp.get('prefix') ?? '';
  const [tab, setTab] = useState<Tab>((sp.get('tab') as Tab) || (prefix ? 'text' : 'rules'));
  const [q, setQ] = useState('');
  const [mod, setMod] = useState('');
  const [part, setPart] = useState<'' | 'I' | 'G'>('');
  const [group, setGroup] = useState<'' | 'jump' | 'balance' | 'rotation'>('');
  const [fav, setFav] = useState<{ id: string; type: string }[]>([]);
  const texts = useOfficialTexts();
  useEffect(() => { favorites().then(setFav); }, [tab]);
  const nq = norm(q.trim());
  const rules = useMemo(() => c.rules.filter((r) => (!mod || r.module === mod) && (!nq || norm(`${r.id} ${r.title} ${r.titleEn ?? ''} ${r.summary} ${(r.tags ?? []).join(' ')}`).includes(nq))), [c, mod, nq]);
  const paras = useMemo(() => c.paragraphs.filter((p) => (!part || p.part === part) && (!prefix || p.id === prefix || p.id.startsWith(prefix + '.')) && (!nq || norm(`${p.num} ${p.title ?? ''} ${texts?.get(p.id) ?? ''}`).includes(nq))).slice(0, 80), [c, part, prefix, nq, texts]);
  const dbs = useMemo(() => c.db.filter((d) => (!group || d.group === group) && (!nq || norm(`${d.code} ${d.rowTextEn} ${d.rowFr ?? ''} ${d.variantFr ?? ''}`).includes(nq))), [c, group, nq]);
  const glossary = c.glossary.filter((g) => !nq || norm(`${g.term} ${g.en} ${g.fr}`).includes(nq));
  return (
    <Page title="Bibliothèque" back="/" subtitle={`${c.rules.length} règles structurées · ${c.paragraphs.length} paragraphes officiels · ${c.db.length} DB`}>
      <input className="input search" type="search" placeholder="Rechercher (français ou anglais, code, numéro…)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Recherche" />
      <Segmented label="Section" value={tab} onChange={(t) => { setTab(t); if (prefix) setSp({}); }} options={[{ v: 'rules', l: 'Règles' }, { v: 'text', l: 'Texte' }, { v: 'db', l: 'DB' }, { v: 'glossary', l: 'Lexique' }, { v: 'fav', l: '★' }]} />
      {tab === 'rules' && (
        <>
          <select className="input" value={mod} onChange={(e) => setMod(e.target.value)} aria-label="Catégorie"><option value="">Toutes les catégories</option>{c.modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select>
          {rules.map((r) => (
            <Link key={r.id} to={`/bibliotheque/r/${r.id}`} className="card clickable slim">
              <div className="row-between"><b>{r.title}</b>{r.reviewNote ? <StatusBadge s="needs_review" /> : null}</div>
              <p className="small muted clamp2">{r.summary}</p>
            </Link>
          ))}
          {!rules.length && <Empty>Aucune règle trouvée. Essaie l’onglet « Texte » qui contient tout le Code.</Empty>}
        </>
      )}
      {tab === 'text' && (
        <>
          {prefix ? <p className="small">Section {prefix} · <button className="linkish" onClick={() => setSp({})}>tout afficher</button></p> : <Segmented label="Partie" value={part} onChange={setPart} options={[{ v: '', l: 'Tout' }, { v: 'I', l: 'Individuel' }, { v: 'G', l: 'Ensembles' }]} />}
          {paras.map((p) => (
            <Link key={p.id} to={`/bibliotheque/p/${encodeURIComponent(p.id)}`} className="card clickable slim">
              <b>#{p.num} {p.title ?? ''}</b> <span className="tiny muted">p. {p.page} · {p.part === 'I' ? 'Individuel' : 'Ensembles'}</span>
              {texts?.get(p.id) && <p className="small muted clamp2" lang="en">{texts.get(p.id)!.slice(0, 200)}</p>}
            </Link>
          ))}
          {texts === null && <p className="tiny muted">Recherche limitée aux numéros et titres : importe ton PDF (Paramètres) pour chercher dans tout le texte officiel.</p>}
          {paras.length === 80 && <p className="tiny muted center">80 premiers résultats : affine ta recherche.</p>}
        </>
      )}
      {tab === 'db' && (
        <>
          <Segmented label="Groupe" value={group} onChange={setGroup} options={[{ v: '', l: 'Tous' }, { v: 'jump', l: 'Sauts' }, { v: 'balance', l: 'Équilibres' }, { v: 'rotation', l: 'Rotations' }]} />
          <div className="db-grid">
            {dbs.map((d) => (
              <Link key={d.code} to={`/bibliotheque/db/${d.code}`} className="db-chip">
                <b>{d.code}</b><span>{d.value.toFixed(2)}</span>
                <span className="tiny clamp2">{d.variantFr ?? d.rowFr ?? d.rowTextEn}</span>
              </Link>
            ))}
          </div>
        </>
      )}
      {tab === 'glossary' && glossary.map((g) => (
        <Card key={g.term} className="slim"><b>{g.term}</b> <span className="muted small">({g.en})</span><p className="small">{g.fr}</p>{g.ref && <RefChip pid={g.ref} />}</Card>
      ))}
      {tab === 'fav' && (fav.length ? fav.map((f) => (
        <Link key={f.id} className="card clickable slim" to={f.type === 'rule' ? `/bibliotheque/r/${f.id}` : f.type === 'db' ? `/bibliotheque/db/${f.id}` : `/bibliotheque/p/${encodeURIComponent(f.id)}`}>
          ★ {f.type === 'rule' ? c.ruleById.get(f.id)?.title : f.type === 'db' ? `DB ${f.id}` : `#${c.paraById.get(f.id)?.num ?? f.id}`}
        </Link>
      )) : <Empty>Aucun favori. Touche ☆ sur une règle, un paragraphe ou une DB.</Empty>)}
    </Page>
  );
}

function FavButton({ id, type }: { id: string; type: 'rule' | 'paragraph' | 'db' }) {
  const [on, setOn] = useState(false);
  useEffect(() => { favorites().then((f) => setOn(f.some((x) => x.id === id))); }, [id]);
  return <button className="icon-btn" aria-pressed={on} aria-label={on ? 'Retirer des favoris' : 'Ajouter aux favoris'} onClick={async () => setOn(await toggleFavorite(id, type))}>{on ? '★' : '☆'}</button>;
}

function NoteBox({ id }: { id: string }) {
  const [t, setT] = useState('');
  const [saved, setSaved] = useState(true);
  useEffect(() => { getNote(id).then((n) => setT(n?.text ?? '')); }, [id]);
  return (
    <Card>
      <h4>Mes notes</h4>
      <textarea className="input" rows={3} value={t} onChange={(e) => { setT(e.target.value); setSaved(false); }} onBlur={async () => { await setNote(id, t); setSaved(true); }} placeholder="Ajoute un moyen mnémotechnique, un exemple vu en compétition…" />
      <p className="tiny muted">{saved ? 'Enregistré sur cet appareil' : 'Enregistrement à la sortie du champ'}</p>
    </Card>
  );
}

function MakeCard({ base }: { base: Omit<Flashcard, 'id' | 'front' | 'back' | 'kind'> & { front: string; back: string } }) {
  const [open, setOpen] = useState(false);
  const [front, setFront] = useState(base.front);
  const [back, setBack] = useState(base.back);
  const [ok, setOk] = useState(false);
  if (ok) return <p className="small ok-text">✓ Flashcard ajoutée à « Mes cartes ».</p>;
  if (!open) return <button className="btn ghost" onClick={() => setOpen(true)}>+ Créer une flashcard</button>;
  return (
    <Card>
      <label>Recto<textarea className="input" rows={2} value={front} onChange={(e) => setFront(e.target.value)} /></label>
      <label>Verso<textarea className="input" rows={3} value={back} onChange={(e) => setBack(e.target.value)} /></label>
      <button className="btn primary" onClick={async () => { await (await db()).put('customCards', { ...base, id: `custom-${Date.now()}`, kind: 'custom', front, back }); setOk(true); }}>Enregistrer</button>
    </Card>
  );
}

export function RulePage() {
  const { id } = useParams();
  const c = useContent();
  const r = id ? c.ruleById.get(id) : undefined;
  if (!r) return <Page title="Règle" back><Empty>Règle introuvable.</Empty></Page>;
  const lessons = c.lessons.filter((l) => l.ruleIds.includes(r.id));
  const firstPara = c.paraById.get(r.paragraphIds[0]);
  return (
    <Page title={r.title} back subtitle={r.titleEn} actions={<FavButton id={r.id} type="rule" />}>
      <Card>
        <OriginBadge o="official" /> <StatusBadge s={r.reviewNote ? 'needs_review' : r.status} />
        <p className="lead">{r.summary}</p>
        {r.value !== undefined && <p>Valeur : <b>{r.value.toFixed(2)}</b></p>}
        {r.penalty && <p>Pénalité : <b>{r.penalty.amount.toFixed(2)}</b> · juge {r.penalty.judge}{r.penalty.per ? ` · ${r.penalty.per}` : ''}</p>}
        <p className="small">{r.paragraphIds.map((p) => <RefChip key={p} pid={p} />)}</p>
      </Card>
      {r.reviewNote && <Card className="warn-left"><b>Point à faire vérifier</b><p className="small">{r.reviewNote}</p></Card>}
      {r.explanation && <Card><OriginBadge o="pedagogical" /><p>{r.explanation}</p></Card>}
      <List title="Conditions" items={r.conditions} />
      <List title="Valide si" items={r.valid} tone="ok" />
      <List title="Non valide si" items={r.invalid} tone="ko" />
      <List title="Exceptions" items={r.exceptions} tone="warn" />
      {r.related?.length ? <Card><h4>Règles liées</h4>{r.related.map((x) => <Link key={x} to={`/bibliotheque/r/${x}`} className="rule-line"><span>{c.ruleById.get(x)?.title ?? x}</span></Link>)}</Card> : null}
      {lessons.length > 0 && <Card><h4>Leçons</h4>{lessons.map((l) => <Link key={l.id} to={`/lecon/${l.id}`} className="rule-line"><span>{l.title}</span><span className="badge">{l.minutes} min</span></Link>)}</Card>}
      <NoteBox id={r.id} />
      <MakeCard base={{ module: r.module, submodule: r.submodule, level: 2, ruleIds: [r.id], front: r.title + ' ?', back: r.summary }} />
      {firstPara && <Link className="btn ghost block" to={`/bibliotheque/p/${encodeURIComponent(firstPara.id)}`}>Voir le texte officiel (p. {firstPara.page})</Link>}
    </Page>
  );
}

const List = ({ title, items, tone }: { title: string; items?: string[]; tone?: string }) =>
  items?.length ? <Card className={tone ? `${tone}-left` : ''}><h4>{title}</h4><ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul></Card> : null;

export function ParagraphPage() {
  const { pid } = useParams();
  const c = useContent();
  const [showPage, setShowPage] = useState(false);
  const p = pid ? c.paraById.get(decodeURIComponent(pid)) : undefined;
  if (!p) return <Page title="Paragraphe" back><Empty>Paragraphe introuvable.</Empty></Page>;
  const rules = c.rules.filter((r) => r.paragraphIds.some((x) => x === p.id || p.id.startsWith(x + '.') || x.startsWith(p.id + '.')));
  const children = c.paragraphs.filter((x) => x.id.startsWith(p.id + '.') && x.depth === p.depth + 1);
  const idx = c.paragraphs.findIndex((x) => x.id === p.id);
  const prev = c.paragraphs[idx - 1], next = c.paragraphs[idx + 1];
  return (
    <Page title={`#${p.num} ${p.title ?? ''}`} back subtitle={`${p.part === 'I' ? 'Individuel' : 'Ensembles'} · chapitre ${p.chapter} · page ${p.page}`} actions={<FavButton id={p.id} type="paragraph" />}>
      <Card className="official">
        <span className="eyebrow">Texte officiel (anglais) · lu dans ton PDF</span>
        <OfficialText pid={p.id} />
        <StatusBadge s={p.status} />
      </Card>
      {rules.length > 0 && <Card><h4>Règles structurées en français</h4>{rules.map((r) => <Link key={r.id} to={`/bibliotheque/r/${r.id}`} className="rule-line"><span>{r.title}</span></Link>)}</Card>}
      {children.length > 0 && <Card><h4>Sous-paragraphes</h4>{children.map((x) => <Link key={x.id} to={`/bibliotheque/p/${encodeURIComponent(x.id)}`} className="rule-line"><span>#{x.num} {x.title ?? ''}</span></Link>)}</Card>}
      <button className="btn ghost block" onClick={() => setShowPage(!showPage)}>{showPage ? 'Masquer la page PDF' : `Afficher la page ${p.page} du PDF`}</button>
      {showPage && <OfficialFigure page={p.page} caption={`Page ${p.page}`} />}
      <NoteBox id={p.id} />
      <div className="grid2">
        {prev && <Link className="btn ghost" to={`/bibliotheque/p/${encodeURIComponent(prev.id)}`}>‹ #{prev.num}</Link>}
        {next && <Link className="btn ghost" to={`/bibliotheque/p/${encodeURIComponent(next.id)}`}>#{next.num} ›</Link>}
      </div>
    </Page>
  );
}

export function DbPage() {
  const { code } = useParams();
  const c = useContent();
  const d: DbElement | undefined = code ? c.dbByCode.get(code) : undefined;
  if (!d) return <Page title="Difficulté" back><Empty>Élément introuvable.</Empty></Page>;
  const same = c.db.filter((x) => x.group === d.group && x.row === d.row && x.page === d.page && x.code !== d.code);
  return (
    <Page title={`DB ${d.code}`} back subtitle={`${{ jump: 'Saut', balance: 'Équilibre', rotation: 'Rotation' }[d.group]} · ${d.value.toFixed(2)} p. · page ${d.page}`} actions={<FavButton id={d.code} type="db" />}>
      <DbPictos code={d.code} />
      <OfficialFigure page={d.page} bbox={d.cellBbox} caption={`Case ${d.code}`} />
      <Card>
        {d.rowFr && <p><b>Ligne du tableau :</b> {d.rowFr}</p>}
        <p><b>Ligne du tableau (officiel) :</b> <span lang="en">{d.rowTextEn}</span></p>
        <p><b>Valeur :</b> {d.value.toFixed(2)} (colonne du tableau officiel)</p>
        {d.variantFr && <p><OriginBadge o="pedagogical" /> {d.variantFr} {d.variantConfidence && d.variantConfidence !== 'high' && <span className="badge b-warn">description à vérifier ({d.variantConfidence === 'low' ? 'confiance faible' : 'confiance moyenne'})</span>}</p>}
        {d.flags?.map((f) => <p key={f} className="small warn-text">⚠️ {f}</p>)}
      </Card>
      {same.length > 0 && <Card><h4>Même ligne du tableau</h4><div className="db-grid">{same.map((x) => <Link key={x.code} to={`/bibliotheque/db/${x.code}`} className="db-chip"><b>{x.code}</b><span>{x.value.toFixed(2)}</span></Link>)}</div></Card>}
      <NoteBox id={`db:${d.code}`} />
      <MakeCard base={{ module: 'db', submodule: d.group === 'jump' ? 'sauts' : d.group === 'balance' ? 'equilibres' : 'rotations', level: 2, ruleIds: [], front: `Valeur de la DB ${d.code} ?`, back: `${d.value.toFixed(2)} · ${d.variantFr ?? d.rowFr ?? d.rowTextEn}`, figure: { code: d.code, page: d.page, bbox: d.cellBbox } }} />
    </Page>
  );
}
