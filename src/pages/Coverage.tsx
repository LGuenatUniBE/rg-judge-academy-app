import { useMemo, useState } from 'react';
import { t } from '../i18n/i18n';
import { Link } from 'react-router-dom';
import { useContent } from '../content/store';
import { Card, Page, Segmented, StatusBadge } from '../ui/kit';
import { coverageMatrix } from '../learning/coverage';

/** Coverage matrix: every top-level section of the Code, with what exists and what remains. Computed, never hand-written. */
export function Coverage() {
  const c = useContent();
  const rows = useMemo(() => coverageMatrix(c), [c]);
  const [part, setPart] = useState<'I' | 'G'>('I');
  const review = [...c.rules.filter((r) => r.reviewNote).map((r) => ({ id: r.id, t: r.title, n: r.reviewNote!, to: `/bibliotheque/r/${r.id}` })),
    ...c.db.filter((d) => d.variantConfidence && d.variantConfidence !== 'high').map((d) => ({ id: d.code, t: `DB ${d.code}`, n: d.variantConfidence === 'low' ? t('Description pédagogique de la figure en confiance faible : comparer avec la case du tableau.') : t('Description pédagogique de la figure en confiance moyenne : comparer avec la case du tableau.'), to: `/bibliotheque/db/${d.code}` }))];
  const tot = rows.reduce((a, r) => ({ p: a.p + r.paragraphs, w: a.w + r.paragraphsWithContent }), { p: 0, w: 0 });
  return (
    <Page title={t('Couverture du Code')} back subtitle={t('{w}/{p} paragraphes reliés à du contenu pédagogique', { w: tot.w, p: tot.p })}>
      <Segmented label={t('Partie')} value={part} onChange={setPart} options={[{ v: 'I', l: t('Individuel') }, { v: 'G', l: t('Ensembles') }]} />
      <div className="table-wrap">
        <table className="cov">
          <thead><tr><th>{t('Section')}</th><th>{t('Statut')}</th><th>¶</th><th>{t('Règles')}</th><th>{t('Leçons')}</th><th>{t('Q.')}</th><th>{t('Cartes')}</th><th>{t('Fig.')}</th><th>{t('Reste à faire')}</th></tr></thead>
          <tbody>
            {rows.filter((r) => r.part === part).map((r) => (
              <tr key={r.id}>
                <td><Link to={`/bibliotheque/p/${encodeURIComponent(r.id)}`}>{r.title}</Link><div className="tiny muted">{t('p.')} {r.page}</div></td>
                <td><StatusBadge s={r.status} /></td>
                <td>{r.paragraphsWithContent}/{r.paragraphs}</td><td>{r.rules}</td><td>{r.lessons}</td><td>{r.questions}</td><td>{r.flashcards}</td><td>{r.figures}</td>
                <td className="small">{r.remaining}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Card className="warn-left">
        <h3>{t('Nécessite une vérification humaine ({n})', { n: review.length })}</h3>
        <p className="tiny muted">{t('Ces points n’ont pas été interprétés à ta place : le Code est ambigu ou l’extraction doit être confirmée.')}</p>
        {review.map((x) => <Link key={x.id} to={x.to} className="rule-line"><span><b>{x.t}</b><br /><span className="small">{x.n}</span></span></Link>)}
      </Card>
      <p className="tiny muted">{t('Statuts : Non traitée · Extraite (texte officiel disponible) · Contenu créé (règles, leçons, questions) · Vérifiée (relue par une personne) · Vérification humaine (ambiguïté signalée).')}</p>
    </Page>
  );
}
