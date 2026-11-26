import { useMemo, useState } from 'react';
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
    ...c.db.filter((d) => d.variantConfidence && d.variantConfidence !== 'high').map((d) => ({ id: d.code, t: `DB ${d.code}`, n: `Description pédagogique de la figure en confiance ${d.variantConfidence === 'low' ? 'faible' : 'moyenne'} : comparer avec la case du tableau.`, to: `/bibliotheque/db/${d.code}` }))];
  const tot = rows.reduce((a, r) => ({ p: a.p + r.paragraphs, w: a.w + r.paragraphsWithContent }), { p: 0, w: 0 });
  return (
    <Page title="Couverture du Code" back subtitle={`${tot.w}/${tot.p} paragraphes reliés à du contenu pédagogique`}>
      <Segmented label="Partie" value={part} onChange={setPart} options={[{ v: 'I', l: 'Individuel' }, { v: 'G', l: 'Ensembles' }]} />
      <div className="table-wrap">
        <table className="cov">
          <thead><tr><th>Section</th><th>Statut</th><th>¶</th><th>Règles</th><th>Leçons</th><th>Q.</th><th>Cartes</th><th>Fig.</th><th>Reste à faire</th></tr></thead>
          <tbody>
            {rows.filter((r) => r.part === part).map((r) => (
              <tr key={r.id}>
                <td><Link to={`/bibliotheque/p/${encodeURIComponent(r.id)}`}>{r.title}</Link><div className="tiny muted">p. {r.page}</div></td>
                <td><StatusBadge s={r.status} /></td>
                <td>{r.paragraphsWithContent}/{r.paragraphs}</td><td>{r.rules}</td><td>{r.lessons}</td><td>{r.questions}</td><td>{r.flashcards}</td><td>{r.figures}</td>
                <td className="small">{r.remaining}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Card className="warn-left">
        <h3>Nécessite une vérification humaine ({review.length})</h3>
        <p className="tiny muted">Ces points n’ont pas été interprétés à ta place : le Code est ambigu ou l’extraction doit être confirmée.</p>
        {review.map((x) => <Link key={x.id} to={x.to} className="rule-line"><span><b>{x.t}</b><br /><span className="small">{x.n}</span></span></Link>)}
      </Card>
      <p className="tiny muted">Statuts : Non traitée · Extraite (texte officiel disponible) · Contenu créé (règles, leçons, questions) · Vérifiée (relue par une personne) · Vérification humaine (ambiguïté signalée).</p>
    </Page>
  );
}
