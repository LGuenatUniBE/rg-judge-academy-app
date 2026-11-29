import { LANGS, getLang, setLang, t } from '../i18n/i18n';

/** Compact FR / DE / EN switch for page headers. */
export function LangSwitch() {
  const cur = getLang();
  return (
    <div className="lang-switch" role="group" aria-label={t('Langue')}>
      {LANGS.map((l) => (
        <button key={l.id} className={l.id === cur ? 'on' : ''} aria-pressed={l.id === cur} title={l.label} lang={l.id} onClick={() => setLang(l.id)}>{l.flag}</button>
      ))}
    </div>
  );
}
