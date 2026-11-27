import { useEffect, useState } from 'react';
import { kvGet, kvSet } from '../storage/db';

/** Shown once at first launch, and readable again in Settings. */
export function DisclaimerText() {
  return (
    <>
      <p>RG Judge Academy est un <b>outil d’étude personnel et non officiel</b>, pensé comme un carnet de révision (à la manière d’un Quizlet) pour apprendre le Code de pointage de gymnastique rythmique.</p>
      <ul>
        <li>L’application n’a <b>aucun lien avec la FIG</b> ni avec une fédération nationale, et n’est pas validée par elles.</li>
        <li>Elle ne contient pas le Code : elle l’affiche uniquement à partir du PDF que chaque utilisatrice importe elle-même sur son appareil.</li>
        <li>Les résumés, questions, exemples et dessins sont des aides pédagogiques. Ils peuvent contenir des erreurs ou des simplifications.</li>
        <li><b>Seul le Code de pointage officiel de la FIG fait foi.</b> L’application ne remplace ni le Code, ni une formation de juge, ni l’avis d’une juge brevetée.</li>
        <li>L’application est fournie telle quelle, sans garantie. Ses autrices déclinent toute responsabilité quant à l’usage qui en est fait (entraînement, compétition, jugement).</li>
      </ul>
    </>
  );
}

export function DisclaimerGate() {
  const [show, setShow] = useState(false);
  useEffect(() => { kvGet<boolean>('disclaimerAccepted', false).then((ok) => setShow(!ok)); }, []);
  if (!show) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="disc-title">
      <div className="modal card">
        <h2 id="disc-title">Avant de commencer</h2>
        <DisclaimerText />
        <button className="btn primary block" onClick={async () => { await kvSet('disclaimerAccepted', true); setShow(false); }}>J’ai compris</button>
      </div>
    </div>
  );
}
