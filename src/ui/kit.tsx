import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { onPdfChange, renderCrop, pdfInfo, officialTexts } from '../pdf/pdf';
import { useContent } from '../content/store';
import { t } from '../i18n/i18n';
import type { DecisionNode, Origin, VerifStatus } from '../domain/types';

export function Page({ title, back, children, actions, subtitle }: { title: string; back?: boolean | string; children: ReactNode; actions?: ReactNode; subtitle?: string }) {
  const nav = useNavigate();
  return (
    <div className="page">
      <header className="page-head">
        {back ? <button className="icon-btn" aria-label={t('Retour')} onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))}>‹</button> : null}
        <div className="page-title">
          <h1>{title}</h1>
          {subtitle ? <p className="muted">{subtitle}</p> : null}
        </div>
        {actions}
      </header>
      <main className="page-body">{children}</main>
    </div>
  );
}

export const Card = ({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) => (
  <section className={`card ${className} ${onClick ? 'clickable' : ''}`} onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}>{children}</section>
);

export const Bar = ({ value, tone = 'sage', label }: { value: number; tone?: string; label?: string }) => (
  <div className="bar" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
    <div className={`bar-fill tone-${tone}`} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
  </div>
);

const STATUS: Record<VerifStatus, [string, string]> = {
  untreated: ['Non traitée', 'grey'], extracted: ['Extraite', 'blue'], content: ['Contenu créé', 'lav'], verified: ['Vérifiée', 'ok'], needs_review: ['Vérification humaine', 'warn'],
};
export const StatusBadge = ({ s }: { s: VerifStatus }) => <span className={`badge b-${STATUS[s][1]}`}>{t(STATUS[s][0])}</span>;

const ORIGIN: Record<Origin, string> = { official: 'Règle officielle', pedagogical: 'Explication pédagogique', fictional: 'Exemple fictif' };
export const OriginBadge = ({ o }: { o: Origin }) => <span className={`badge o-${o}`}>{t(ORIGIN[o])}</span>;

/** Clickable reference to an official paragraph. */
export function RefChip({ pid }: { pid: string }) {
  const c = useContent();
  const p = c.paraById.get(pid);
  if (!p) return <span className="ref">{pid}</span>;
  return <Link className="ref" to={`/bibliotheque/p/${encodeURIComponent(pid)}`}>#{p.num} · p. {p.page}{p.part === 'G' ? ` · ${t('Ens.')}` : ''}</Link>;
}

export function usePdfReady() {
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => {
    const check = () => pdfInfo().then((i) => setReady(!!i));
    check();
    const off = onPdfChange(check);
    return () => { off(); };
  }, []);
  return ready;
}

/** Official paragraph texts, read from the user's own PDF. null = no PDF imported; undefined = loading. */
export function useOfficialTexts() {
  const c = useContent();
  const ready = usePdfReady();
  const [m, setM] = useState<Map<string, string> | null | undefined>(undefined);
  useEffect(() => {
    if (ready === null) return;
    if (!ready) { setM(null); return; }
    let alive = true;
    setM(undefined);
    officialTexts(c.paragraphs).then((x) => alive && setM(x));
    return () => { alive = false; };
  }, [ready, c]);
  return m;
}

/** Shows the official text of a paragraph, or explains how to get it. */
export function OfficialText({ pid, max }: { pid: string; max?: number }) {
  const texts = useOfficialTexts();
  if (texts === undefined) return <p className="small muted">{t('Lecture du texte officiel dans ton PDF…')}</p>;
  if (texts === null) return <div className="fig-missing"><b>{t('Texte officiel')}</b><span>{t('Il n’est pas inclus dans l’app (droits FIG). Importe ton PDF du Code dans les Paramètres pour le lire ici, hors ligne.')} <Link to="/parametres">{t('Paramètres')}</Link></span></div>;
  const txt = texts.get(pid);
  if (!txt) return <p className="small warn-text">{t('Paragraphe introuvable dans ce PDF : vérifie qu’il s’agit bien de l’édition 2025-2028 du 1er avril 2025.')}</p>;
  return <div className="official-text" lang="en">{max && txt.length > max ? txt.slice(0, max) + '…' : txt}</div>;
}

/** Official figure rendered from the user's local PDF. Never replaced by a generated drawing. */
export function OfficialFigure({ page, bbox, caption, hideBadge }: { page: number; bbox?: [number, number, number, number]; caption?: string; hideBadge?: boolean }) {
  const ready = usePdfReady();
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    renderCrop(page, bbox, { scale: bbox ? 3 : 1.5, hideBadge }).then((u) => alive && setUrl(u)).catch(() => alive && setErr(true));
    return () => { alive = false; };
  }, [ready, page, bbox?.join(','), hideBadge]);
  if (ready === false)
    return (
      <div className="fig-missing">
        <b>{t('Figure officielle (p. {page})', { page })}</b>
        <span>{t('Importe ton PDF du Code dans les Paramètres pour afficher les figures officielles ici, hors ligne.')} <Link to="/parametres">{t('Paramètres')}</Link></span>
      </div>
    );
  if (err) return <div className="fig-missing">{t('Figure p. {page} impossible à afficher : à vérifier dans le PDF.', { page })}</div>;
  return (
    <figure className="official-fig">
      {url ? <img src={url} alt={caption ?? t('Figure officielle, page {page}', { page })} /> : <div className="spinner" />}
      <figcaption><span className="badge o-official">{t('Figure officielle FIG')}</span> {caption ?? ''} · p. {page}</figcaption>
    </figure>
  );
}

export function Tree({ node, depth = 0 }: { node: DecisionNode; depth?: number }) {
  if (node.result && !node.yes && !node.no) return <div className={`tree-leaf tone-${node.tone ?? 'ok'}`}>{node.result}</div>;
  return (
    <div className="tree-node" style={{ marginLeft: depth ? 8 : 0 }}>
      <div className="tree-q">{node.q}{node.result ? <> : <b>{node.result}</b></> : null}</div>
      <div className="tree-branches">
        {node.yes && <div className="tree-branch"><span className="tree-lbl yes">{t('Oui')}</span><Tree node={node.yes} depth={depth + 1} /></div>}
        {node.no && <div className="tree-branch"><span className="tree-lbl no">{t('Non')}</span><Tree node={node.no} depth={depth + 1} /></div>}
      </div>
    </div>
  );
}

export function Table({ headers, rows, caption }: { headers: string[]; rows: string[][]; caption?: string }) {
  return (
    <div className="table-wrap">
      <table>
        {caption && <caption>{caption}</caption>}
        <thead><tr>{headers.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export const Segmented = <T extends string | number>({ value, options, onChange, label }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; label: string }) => (
  <div className="segmented" role="radiogroup" aria-label={label}>
    {options.map((o) => (
      <button key={String(o.v)} role="radio" aria-checked={o.v === value} className={o.v === value ? 'on' : ''} onClick={() => onChange(o.v)}>{o.l}</button>
    ))}
  </div>
);

export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;

export const fmtMin = (sec: number) => (sec < 60 ? `${Math.round(sec)} s` : sec < 3600 ? `${Math.round(sec / 60)} min` : `${Math.floor(sec / 3600)} h ${Math.round((sec % 3600) / 60)} min`);
