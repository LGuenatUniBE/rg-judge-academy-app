import { useEffect, useRef, useState } from 'react';
import { LANGS, getLang, locale, setLang, t } from '../i18n/i18n';
import { Link } from 'react-router-dom';
import { useContent } from '../content/store';
import { Card, Page, Segmented } from '../ui/kit';
import { DisclaimerText } from '../ui/Disclaimer';
import { DEFAULT_SETTINGS, getSettings, saveSettings, type Settings as S } from '../storage/progress';
import { exportProgress, importProgress, kvGet, kvSet, resetProgress } from '../storage/db';
import { importPdf, pdfInfo, removePdf } from '../pdf/pdf';
import { applyTheme } from '../ui/theme';

export function Settings() {
  const c = useContent();
  const [s, setS] = useState<S>(DEFAULT_SETTINGS);
  const [pdf, setPdf] = useState<Awaited<ReturnType<typeof pdfInfo>>>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastExport, setLastExport] = useState<number | null>(null);
  const pdfInput = useRef<HTMLInputElement>(null);
  const jsonInput = useRef<HTMLInputElement>(null);
  useEffect(() => { getSettings().then(setS); pdfInfo().then(setPdf); kvGet<number | null>('lastExport', null).then(setLastExport); }, []);
  const update = async (p: Partial<S>) => { const n = { ...s, ...p }; setS(n); await saveSettings(n); applyTheme(n); };

  const onPdf = async (f?: File) => {
    if (!f) return;
    setBusy(true); setMsg(null);
    try {
      const r = await importPdf(f, c.meta.pageCount);
      setPdf(await pdfInfo());
      setMsg(r.warning ?? t('PDF importé ({n} pages). Les figures officielles s’affichent maintenant hors ligne.', { n: r.pages }));
    } catch (e) { setMsg(`${t('Import impossible :')} ${String(e)}`); }
    setBusy(false);
  };
  const doExport = async () => {
    const data = await exportProgress();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const name = `rg-judge-academy-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    // iOS: the share sheet lets the user save to Fichiers / iCloud Drive
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); } catch { /* cancelled */ } }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    await kvSet('lastExport', Date.now()); setLastExport(Date.now());
  };
  const doImport = async (f?: File) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!confirmLike(t('Importer remplacera ta progression actuelle sur cet appareil.'))) return;
      await importProgress(data);
      setMsg(t('Progression importée.')); getSettings().then((n) => { setS(n); applyTheme(n); });
    } catch (e) { setMsg(String(e instanceof Error ? e.message : e)); }
  };
  return (
    <Page title={t('Paramètres')} back="/">
      {msg && <Card className="slim info"><p className="small">{msg}</p></Card>}
      <Card>
        <h3>{t('Langue')}</h3>
        <Segmented label={t('Langue')} value={getLang()} onChange={setLang} options={LANGS.map((l) => ({ v: l.id, l: l.label }))} />
        <p className="tiny muted">{t('Les termes officiels du Code restent en anglais, comme dans le PDF de la FIG.')}</p>
        <h3>{t('Affichage')}</h3>
        <Segmented label={t('Thème')} value={s.theme} onChange={(theme) => update({ theme })} options={[{ v: 'auto', l: t('Auto') }, { v: 'light', l: t('Clair') }, { v: 'dark', l: t('Sombre') }]} />
        <Segmented label={t('Taille du texte')} value={s.fontScale} onChange={(fontScale) => update({ fontScale })} options={[{ v: 0.9, l: 'A−' }, { v: 1, l: 'A' }, { v: 1.15, l: 'A+' }, { v: 1.3, l: 'A++' }]} />
        <Segmented label={t('Objectif quotidien')} value={s.dailyGoal} onChange={(dailyGoal) => update({ dailyGoal })} options={([5, 10, 15, 20, 30] as const).map((v) => ({ v, l: `${v} min` }))} />
      </Card>
      <Card>
        <h3>{t('PDF officiel du Code')}</h3>
        <p className="small">{t('Le PDF n’est pas inclus dans l’app (droits FIG). Importe ta copie une fois : elle reste sur cet appareil et sert à afficher les figures officielles et les pages, hors ligne.')}</p>
        <p className="small">{t('Édition attendue :')} <b>{c.meta.pdfFileName}</b> ({c.meta.pageCount} {t('pages')}).</p>
        {pdf ? <p className="small ok-text">✓ {pdf.name} · {pdf.pages} {t('pages')} · {(pdf.size / 1e6).toFixed(1)} {t('Mo')}</p> : <p className="small warn-text">{t('Aucun PDF importé.')}</p>}
        <input ref={pdfInput} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => onPdf(e.target.files?.[0])} />
        <div className="grid2">
          <button className="btn primary" disabled={busy} onClick={() => pdfInput.current?.click()}>{busy ? t('Import…') : pdf ? t('Remplacer le PDF') : t('Importer le PDF')}</button>
          {pdf && <button className="btn ghost" onClick={async () => { await removePdf(); setPdf(null); }}>{t('Retirer le PDF')}</button>}
        </div>
      </Card>
      <Card>
        <h3>{t('Sauvegarde')}</h3>
        <p className="small">{t('Ta progression est enregistrée automatiquement sur cet appareil, sans compte. Exporte-la de temps en temps (Fichiers ou iCloud Drive) : c’est ta sécurité si Safari efface les données ou si tu changes de téléphone.')}</p>
        <p className="small">{t('Ta progression reste uniquement sur ton appareil : rien n’est envoyé sur Internet. Si tu partages le lien de l’app, chaque personne a sa propre progression, vierge au départ.')}</p>
        <p className="tiny muted">{t('Dernier export :')} {lastExport ? new Date(lastExport).toLocaleDateString(locale()) : t('jamais')}</p>
        <input ref={jsonInput} type="file" accept="application/json,.json" hidden onChange={(e) => doImport(e.target.files?.[0])} />
        <div className="grid2">
          <button className="btn" onClick={doExport}>{t('Exporter ma progression')}</button>
          <button className="btn" onClick={() => jsonInput.current?.click()}>{t('Importer une sauvegarde')}</button>
        </div>
        <ResetButton onDone={() => setMsg(t('Progression réinitialisée.'))} />
      </Card>
      <Card>
        <h3>{t('À propos et avertissement')}</h3>
        <p className="small">{c.meta.title} · {c.meta.edition} · {c.meta.publication}{c.meta.validFrom ? ` · ${t('valable dès le {d}', { d: c.meta.validFrom })}` : ''} · {t('errata du {d}', { d: c.meta.errataDate })}</p>
        <p className="small">{t('Contenu : version {v} générée le {d}. Le contenu se met à jour sans réinstaller l’app.', { v: c.meta.contentVersion.slice(0, 12), d: new Date(c.meta.generatedAt).toLocaleDateString(locale()) })}</p>
        <div className="small disclaimer"><DisclaimerText /></div>
        <Link to="/couverture" className="btn ghost block">{t('Matrice de couverture et points à vérifier')}</Link>
      </Card>
    </Page>
  );
}

function ResetButton({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  if (step === 0) return <button className="btn ghost danger block" onClick={() => setStep(1)}>{t('Réinitialiser ma progression…')}</button>;
  return (
    <div className="confirm">
      <p className="small"><b>{t('Tout effacer ?')}</b> {t('Cartes, réponses, notes et favoris seront supprimés. Pense à exporter avant.')}</p>
      <div className="grid2">
        <button className="btn danger" onClick={async () => { await resetProgress(); setStep(0); onDone(); }}>{t('Oui, effacer')}</button>
        <button className="btn ghost" onClick={() => setStep(0)}>{t('Annuler')}</button>
      </div>
    </div>
  );
}

// window.confirm works on iOS Safari standalone; kept isolated so tests can stub it
function confirmLike(text: string) { return typeof window === 'undefined' || typeof window.confirm !== 'function' ? true : window.confirm(text); }
