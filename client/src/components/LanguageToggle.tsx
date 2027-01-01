import { useI18n } from '../lib/i18n.tsx';

export default function LanguageToggle() {
  const { lang, setLang, t } = useI18n();

  return (
    <div className="language-toggle" role="group" aria-label={t('language')}>
      <button
        type="button"
        className={lang === 'en' ? 'active' : ''}
        onClick={() => setLang('en')}
      >
        EN
      </button>
      <button
        type="button"
        className={lang === 'es' ? 'active' : ''}
        onClick={() => setLang('es')}
      >
        ES
      </button>
    </div>
  );
}
