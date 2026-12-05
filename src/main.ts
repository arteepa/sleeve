import '@fontsource-variable/sometype-mono';
import './styles/main.css';
import { getLocale, onLocaleChange, resolveInitialLocale, setLocale, type Locale } from './i18n';
import { startApp } from './ui/app';

function setupLanguageSwitch(): void {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-lang]'));
  const sync = () => {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.lang === getLocale()));
  };
  for (const b of buttons) {
    b.addEventListener('click', () => {
      const lang = b.dataset.lang as Locale;
      if (lang !== getLocale()) setLocale(lang, { remember: true, syncUrl: true });
    });
  }
  onLocaleChange(sync);
  sync();
}

const initial = resolveInitialLocale();
setLocale(initial.locale, { syncUrl: initial.syncUrl });
setupLanguageSwitch();
startApp();
