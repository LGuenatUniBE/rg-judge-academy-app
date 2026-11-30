import { useContent } from '../content/store';
import { t } from '../i18n/i18n';
import type { DbElement, DbGroup } from '../domain/types';
import { DbPictos } from './Picto';
import { OfficialFigure } from './kit';

const pts = (v: number) => v.toFixed(2);

/** Value of extra turns for a rotation (#12.2.5 to #12.2.8), from the structured data in the bundle. */
export function TurnsLine({ e }: { e: DbElement }) {
  const x = e.turns;
  if (!x) return null;
  if (x.add === null) return <p className="small turns">{t('Tours en plus : à vérifier, ce code n’est pas cité nommément en #12.2.5 à #12.2.8.')}</p>;
  if (x.add === 0) return <p className="small turns">{t('Tours en plus : pas de valeur en plus (intitulé du type).')}</p>;
  return (
    <p className="small turns">
      {t('Tours en plus ({ref}) : +{a} par {d}° supplémentaires.', { ref: x.ref, a: pts(x.add), d: x.deg })}{' '}
      <span className="muted">{t('Base {d}° = {v} · {d2}° = {v2} · {d3}° = {v3}', { d: x.deg, v: pts(e.value), d2: 2 * x.deg, v2: pts(e.value + x.add), d3: 3 * x.deg, v3: pts(e.value + 2 * x.add) })}</span>
    </p>
  );
}

/** One DB code: Léa's pictogram(s), value, what distinguishes this code. */
export function DbCard({ e, figure }: { e: DbElement; figure?: boolean }) {
  return (
    <div className="db-card">
      <div className="row-between"><b className="db-code">{e.code}</b><span className="badge value">{pts(e.value)}</span></div>
      <DbPictos code={e.code} />
      {e.explFr && <p className="small">{e.explFr}</p>}
      <TurnsLine e={e} />
      {figure && <OfficialFigure page={e.page} bbox={e.cellBbox} caption={t('Figure du Code (p. {p})', { p: e.page })} />}
    </div>
  );
}

/** Every element of a DB table, grouped by type (row), with Léa's pictograms and the value of each code. */
export function DbCatalogue({ group }: { group: DbGroup }) {
  const c = useContent();
  const els = c.db.filter((e) => e.group === group);
  const rows = [...new Set(els.map((e) => e.row))].sort((a, b) => a - b);
  return (
    <div className="catalogue">
      <p className="center"><span className="badge o-pedagogical">{t('Dessins de Léa · non officiels')}</span> <span className="tiny muted">{t('Le Code fait foi.')}</span></p>
      {rows.map((r) => {
        const list = els.filter((e) => e.row === r);
        return (
          <details key={r} className="card catalogue-row">
            <summary>
              <b>{t('Type {n}', { n: r })}</b> · {list[0].rowFr ?? list[0].rowTextEn}
              <span className="muted small"> · {list.map((e) => pts(e.value)).join(' / ')}</span>
            </summary>
            <div className="db-grid">{list.map((e) => <DbCard key={e.code} e={e} />)}</div>
          </details>
        );
      })}
    </div>
  );
}
