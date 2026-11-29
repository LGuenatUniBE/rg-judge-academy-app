import { useState } from 'react';
import { getLang, t } from '../i18n/i18n';

const REPO_ISSUES = 'https://github.com/LGuenatUniBE/rg-judge-academy-app/issues/new';
const SUPPORT_MAIL = 'rg.app.support@gmail.com';

/** "Report an error" on a sheet: pre-filled GitHub issue, or e-mail. Nothing is sent by the app itself. */
export function ReportError({ kind, id, title, module }: { kind: string; id: string; title?: string; module?: string }) {
  const [open, setOpen] = useState(false);
  const subject = `[${kind}] ${id}${title ? ` · ${title}` : ''}`;
  const body = [
    `${t('Fiche')} : ${kind} ${id}`,
    title ? `${t('Titre')} : ${title}` : '',
    module ? `${t('Module')} : ${module}` : '',
    `${t('Langue')} : ${getLang().toUpperCase()}`,
    `${t('Page')} : ${location.hash || '/'}`,
    '',
    `${t('Ce qui ne va pas')} :`,
    '',
    `${t('Ce que dit le Code (paragraphe, page)')} :`,
    '',
  ].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
  const gh = `${REPO_ISSUES}?${new URLSearchParams({ title: subject, body, labels: 'contenu' })}`;
  const mail = `mailto:${SUPPORT_MAIL}?subject=${encodeURIComponent(`RG Judge Academy · ${subject}`)}&body=${encodeURIComponent(body)}`;
  if (!open) return <button className="btn ghost block report-btn" onClick={() => setOpen(true)}>⚑ {t('Signaler une erreur')}</button>;
  return (
    <div className="card report">
      <b>{t('Signaler une erreur')}</b>
      <p className="small muted">{t('Le message est pré-rempli avec la fiche concernée. Ajoute ce qui ne va pas et, si possible, le paragraphe du Code.')}</p>
      <div className="grid2">
        <a className="btn" href={gh} target="_blank" rel="noopener noreferrer">{t('Sur GitHub')}</a>
        <a className="btn" href={mail}>{t('Par e-mail')}</a>
      </div>
      <p className="tiny muted">{t('GitHub demande un compte (gratuit) et le signalement est public. L’e-mail ouvre ta messagerie : {m}.', { m: SUPPORT_MAIL })}</p>
      <button className="linkish small" onClick={() => setOpen(false)}>{t('Fermer')}</button>
    </div>
  );
}
