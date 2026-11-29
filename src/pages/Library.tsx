import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useContent } from '../content/store';
import { DbPictos } from '../ui/Picto';
import { Card, Empty, OfficialFigure, OfficialText, OriginBadge, Page, RefChip, Segmented, StatusBadge, useOfficialTexts } from '../ui/kit';
import { favorites, getNote, setNote, toggleFavorite } from '../storage/progress';
import { db } from '../storage/db';
import { t } from '../i18n/i18n';
import { ReportError } from '../ui/ReportError';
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
    <Page title={t('Bibliothèque')} back="/" subtitle={t('{r} règles structurées · {p} paragraphes officiels · {d} DB', { r: c.rules.length, p: c.paragraphs.length, d: c.db.length })}>
      <input className="input search" type="search" placeholder={t('Rechercher (français ou anglais, code, numéro…)')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Recherche')} />
      <Segmented label={t('Section')} value={tab} onChange={(x) => { setTab(x); if (prefix) setSp({}); }} options={[{ v: 'rules', l: t('Règles') }, { v: 'text', l: t('Texte') }, { v: 'db', l: 'DB' }, { v: 'glossary', l: t('Lexique') }, { v: 'fav', l: '★' }]} />
      {tab === 'rules' && (
        <>
          <select className="input" value={mod} onChange={(e) => setMod(e.target.value)} aria-label={t('Catégorie')}><option value="">{t('Toutes les catégories')}</option>{c.modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select>
          {rules.map((r) => (
            <Link key={r.id} to={`/bibliotheque/r/${r.id}`} className="card clickable slim">
              <div className="row-between"><b>{r.title}</b>{r.reviewNote ? <StatusBadge s="needs_review" /> : null}</div>
              <p className="small muted clamp2">{r.summary}</p>
            </Link>
          ))}
          {!rules.length && <Empty>{t('Aucune règle trouvée. Essaie l’onglet « Texte » qui contient tout le Code.')}</Empty>}
        </>
      )}
      {tab === 'text' && (
        <>
          {prefix ? <p className="small">{t('Section')} {prefix} · <button className="linkish" onClick={() => setSp({})}>{t('tout afficher')}</button></p> : <Segmented label={t('Partie')} value={part} onChange={setPart} options={[{ v: '', l: t('Tout') }, { v: 'I', l: t('Individuel') }, { v: 'G', l: t('Ensembles') }]} />}
          {paras.map((p) => (
            <Link key={p.id} to={`/bibliotheque/p/${encodeURIComponent(p.id)}`} className="card clickable slim">
              <b>#{p.num} {p.title ?? ''}</b> <span className="tiny muted">p. {p.page} · {p.part === 'I' ? t('Individuel') : t('Ensembles')}</span>
              {texts?.get(p.id) && <p className="small muted clamp2" lang="en">{texts.get(p.id)!.slice(0, 200)}</p>}
            </Link>
          ))}
          {texts === null && <p className="tiny muted">{t('Recherche limitée aux numéros et titres : importe ton PDF (Paramètres) pour chercher dans tout le texte officiel.')}</p>}
          {paras.length === 80 && <p className="tiny muted center">{t('80 premiers résultats : affine ta recherche.')}</p>}
        </>
      )}
      {tab === 'db' && (
        <>
          <Segmented label={t('Groupe')} value={group} onChange={setGroup} options={[{ v: '', l: t('Tous') }, { v: 'jump', l: t('Sauts') }, { v: 'balance', l: t('Équilibres') }, { v: 'rotation', l: t('Rotations') }]} />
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
      )) : <Empty>{t('Aucun favori. Touche ☆ sur une règle, un paragraphe ou une DB.')}</Empty>)}
    </Page>
  );
}

function FavButton({ id, type }: { id: string; type: 'rule' | 'paragraph' | 'db' }) {
  const [on, setOn] = useState(false);
  useEffect(() => { favorites().then((f) => setOn(f.some((x) => x.id === id))); }, [id]);
  return <button className="icon-btn" aria-pressed={on} aria-label={on ? t('Retirer des favoris') : t('Ajouter aux favoris')} onClick={async () => setOn(await toggleFavorite(id, type))}>{on ? '★' : '☆'}</button>;
}

function NoteBox({ id }: { id: string }) {
  const [txt, setT] = useState('');
  const [saved, setSaved] = useState(true);
  useEffect(() => { getNote(id).then((n) => setT(n?.text ?? '')); }, [id]);
  return (
    <Card>
      <h4>{t('Mes notes')}</h4>
      <textarea className="input" rows={3} value={txt} onChange={(e) => { setT(e.target.value); setSaved(false); }} onBlur={async () => { await setNote(id, txt); setSaved(true); }} placeholder={t('Ajoute un moyen mnémotechnique, un exemple vu en compétition…')} />
      <p className="tiny muted">{saved ? t('Enregistré sur cet appareil') : t('Enregistrement à la sortie du champ')}</p>
    </Card>
  );
}

function MakeCard({ base }: { base: Omit<Flashcard, 'id' | 'front' | 'back' | 'kind'> & { front: string; back: string } }) {
  const [open, setOpen] = useState(false);
  const [front, setFront] = useState(base.front);
  const [back, setBack] = useState(base.back);
  const [ok, setOk] = useState(false);
  if (ok) return <p className="small ok-text">✓ {t('Flashcard ajoutée à « Mes cartes ».')}</p>;
  if (!open) return <button className="btn ghost" onClick={() => setOpen(true)}>+ {t('Créer une flashcard')}</button>;
  return (
    <Card>
      <label>{t('Recto')}<textarea className="input" rows={2} value={front} onChange={(e) => setFront(e.target.value)} /></label>
      <label>{t('Verso')}<textarea className="input" rows={3} value={back} onChange={(e) => setBack(e.target.value)} /></label>
      <button className="btn primary" onClick={async () => { await (await db()).put('customCards', { ...base, id: `custom-${Date.now()}`, kind: 'custom', front, back }); setOk(true); }}>{t('Enregistrer')}</button>
    </Card>
  );
}

export function RulePage() {
  const { id } = useParams();
  const c = useContent();
  const r = id ? c.ruleById.get(id) : undefined;
  if (!r) return <Page title={t('Règle')} back><Empty>{t('Règle introuvable.')}</Empty></Page>;
  const lessons = c.lessons.filter((l) => l.ruleIds.includes(r.id));
  const firstPara = c.paraById.get(r.paragraphIds[0]);
  return (
    <Page title={r.title} back subtitle={r.titleEn} actions={<FavButton id={r.id} type="rule" />}>
      <Card>
        <OriginBadge o="official" /> <StatusBadge s={r.reviewNote ? 'needs_review' : r.status} />
        <p className="lead">{r.summary}</p>
        {r.value !== undefined && <p>{t('Valeur')} : <b>{r.value.toFixed(2)}</b></p>}
        {r.penalty && <p>{t('Pénalité')} : <b>{r.penalty.amount.toFixed(2)}</b> · {t('juge')} {r.penalty.judge}{r.penalty.per ? ` · ${r.penalty.per}` : ''}</p>}
        <p className="small">{r.paragraphIds.map((p) => <RefChip key={p} pid={p} />)}</p>
      </Card>
      {r.reviewNote && <Card className="warn-left"><b>{t('Point à faire vérifier')}</b><p className="small">{r.reviewNote}</p></Card>}
      {r.explanation && <Card><OriginBadge o="pedagogical" /><p>{r.explanation}</p></Card>}
      <List title={t('Conditions')} items={r.conditions} />
      <List title={t('Valide si')} items={r.valid} tone="ok" />
      <List title={t('Non valide si')} items={r.invalid} tone="ko" />
      <List title={t('Exceptions')} items={r.exceptions} tone="warn" />
      {r.related?.length ? <Card><h4>{t('Règles liées')}</h4>{r.related.map((x) => <Link key={x} to={`/bibliotheque/r/${x}`} className="rule-line"><span>{c.ruleById.get(x)?.title ?? x}</span></Link>)}</Card> : null}
      {lessons.length > 0 && <Card><h4>{t('Leçons')}</h4>{lessons.map((l) => <Link key={l.id} to={`/lecon/${l.id}`} className="rule-line"><span>{l.title}</span><span className="badge">{l.minutes} min</span></Link>)}</Card>}
      <NoteBox id={r.id} />
      <MakeCard base={{ module: r.module, submodule: r.submodule, level: 2, ruleIds: [r.id], front: r.title + ' ?', back: r.summary }} />
      {firstPara && <Link className="btn ghost block" to={`/bibliotheque/p/${encodeURIComponent(firstPara.id)}`}>{t('Voir le texte officiel (p. {p})', { p: firstPara.page })}</Link>}
      <ReportError kind={t('Règle')} id={r.id} title={r.title} module={c.modules.find((m) => m.id === r.module)?.title} />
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
  if (!p) return <Page title={t('Paragraphe')} back><Empty>{t('Paragraphe introuvable.')}</Empty></Page>;
  const rules = c.rules.filter((r) => r.paragraphIds.some((x) => x === p.id || p.id.startsWith(x + '.') || x.startsWith(p.id + '.')));
  const children = c.paragraphs.filter((x) => x.id.startsWith(p.id + '.') && x.depth === p.depth + 1);
  const idx = c.paragraphs.findIndex((x) => x.id === p.id);
  const prev = c.paragraphs[idx - 1], next = c.paragraphs[idx + 1];
  return (
    <Page title={`#${p.num} ${p.title ?? ''}`} back subtitle={`${p.part === 'I' ? t('Individuel') : t('Ensembles')} · ${t('chapitre')} ${p.chapter} · ${t('page')} ${p.page}`} actions={<FavButton id={p.id} type="paragraph" />}>
      <Card className="official">
        <span className="eyebrow">{t('Texte officiel (anglais) · lu dans ton PDF')}</span>
        <OfficialText pid={p.id} />
        <StatusBadge s={p.status} />
      </Card>
      {rules.length > 0 && <Card><h4>{t('Règles structurées en français')}</h4>{rules.map((r) => <Link key={r.id} to={`/bibliotheque/r/${r.id}`} className="rule-line"><span>{r.title}</span></Link>)}</Card>}
      {children.length > 0 && <Card><h4>{t('Sous-paragraphes')}</h4>{children.map((x) => <Link key={x.id} to={`/bibliotheque/p/${encodeURIComponent(x.id)}`} className="rule-line"><span>#{x.num} {x.title ?? ''}</span></Link>)}</Card>}
      <button className="btn ghost block" onClick={() => setShowPage(!showPage)}>{showPage ? t('Masquer la page PDF') : t('Afficher la page {p} du PDF', { p: p.page })}</button>
      {showPage && <OfficialFigure page={p.page} caption={`${t('Page')} ${p.page}`} />}
      <NoteBox id={p.id} />
      <ReportError kind={t('Paragraphe')} id={`#${p.num}`} title={p.title ?? undefined} />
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
  if (!d) return <Page title={t('Difficulté')} back><Empty>{t('Élément introuvable.')}</Empty></Page>;
  const same = c.db.filter((x) => x.group === d.group && x.row === d.row && x.page === d.page && x.code !== d.code);
  return (
    <Page title={`DB ${d.code}`} back subtitle={`${t({ jump: 'Saut', balance: 'Équilibre', rotation: 'Rotation' }[d.group])} · ${d.value.toFixed(2)} p. · ${t('page')} ${d.page}`} actions={<FavButton id={d.code} type="db" />}>
      <DbPictos code={d.code} />
      <OfficialFigure page={d.page} bbox={d.cellBbox} caption={`${t('Case')} ${d.code}`} />
      <Card>
        {d.rowFr && <p><b>{t('Ligne du tableau :')}</b> {d.rowFr}</p>}
        <p><b>{t('Ligne du tableau (officiel) :')}</b> <span lang="en">{d.rowTextEn}</span></p>
        <p><b>{t('Valeur')} :</b> {d.value.toFixed(2)} ({t('colonne du tableau officiel')})</p>
        {d.variantFr && <p><OriginBadge o="pedagogical" /> {d.variantFr} {d.variantConfidence && d.variantConfidence !== 'high' && <span className="badge b-warn">{t('description à vérifier')} ({d.variantConfidence === 'low' ? t('confiance faible') : t('confiance moyenne')})</span>}</p>}
        {d.flags?.map((f) => <p key={f} className="small warn-text">⚠️ {f}</p>)}
      </Card>
      {same.length > 0 && <Card><h4>{t('Même ligne du tableau')}</h4><div className="db-grid">{same.map((x) => <Link key={x.code} to={`/bibliotheque/db/${x.code}`} className="db-chip"><b>{x.code}</b><span>{x.value.toFixed(2)}</span></Link>)}</div></Card>}
      <NoteBox id={`db:${d.code}`} />
      <MakeCard base={{ module: 'db', submodule: d.group === 'jump' ? 'sauts' : d.group === 'balance' ? 'equilibres' : 'rotations', level: 2, ruleIds: [], front: t('Valeur de la DB {c} ?', { c: d.code }), back: `${d.value.toFixed(2)} · ${d.variantFr ?? d.rowFr ?? d.rowTextEn}`, figure: { code: d.code, page: d.page, bbox: d.cellBbox } }} />
      <ReportError kind="DB" id={d.code} title={d.variantFr ?? d.rowFr} module="DB" />
    </Page>
  );
}
