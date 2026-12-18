import { LANGS, useI18n } from '../i18n/index.jsx';

/** Compact EN / ID toggle for the top bars. Global: it is not tied to the account or the profile settings. */
export default function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="lang-switch" role="group" aria-label={t('lang.label')}>
      {LANGS.map((code) => (
        <button key={code} type="button" lang={code} className={`lang-switch__opt${lang === code ? ' is-active' : ''}`}
          aria-pressed={lang === code} title={t(`lang.${code}`)} onClick={() => setLang(code)}>
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
