import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import en from '../translations/en.json';
import ja from '../translations/ja.json';
import tr from '../translations/tr.json';
import zhHans from '../translations/zh-Hans.json';

interface Language {
  label: string;
  shortLabel: string;
  dir: 'ltr' | 'rtl';
  dictionary: Record<keyof typeof en, string>;
}

const LANGUAGES = {
  en: { label: 'English', shortLabel: 'EN', dir: 'ltr', dictionary: en },
  tr: { label: 'Türkçe', shortLabel: 'TR', dir: 'ltr', dictionary: tr },
  'zh-Hans': { label: '简体中文', shortLabel: '中文', dir: 'ltr', dictionary: zhHans },
  ja: { label: '日本語', shortLabel: '日本語', dir: 'ltr', dictionary: ja },
} satisfies Record<string, Language>;

type Locale = keyof typeof LANGUAGES;
const STORAGE_KEY = 'zarestia-locale';
const DEFAULT_LOCALE = 'en';

function isLocale(code: string): code is Locale {
  return Object.hasOwn(LANGUAGES, code);
}

function matchLocale(preference: string): Locale | undefined {
  const locale = new Intl.Locale(preference);
  if (isLocale(locale.baseName)) return locale.baseName;

  // Keep script variants distinct so a traditional Chinese preference uses its next supported language.
  const { language, script } = locale.maximize();
  const scripted = `${language}-${script}`;
  if (isLocale(scripted)) return scripted;
  return isLocale(language) ? language : undefined;
}

@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly activeLocale = signal<Locale>(this.readInitialLocale());

  readonly locale = this.activeLocale.asReadonly();
  readonly languages = Object.entries(LANGUAGES).map(([code, { label }]) => ({ code, label }));
  readonly currentLanguage = computed(() => LANGUAGES[this.locale()]);

  t(key: string, params?: Record<string, string | number>): string {
    const dictionary: Readonly<Record<string, string>> = this.currentLanguage().dictionary;
    const fallback: Readonly<Record<string, string>> = LANGUAGES[DEFAULT_LOCALE].dictionary;
    const text = dictionary[key] ?? fallback[key] ?? key;
    if (!params) return text;
    return text.replace(/\{\{(\w+)\}\}/g, (placeholder, name: string) =>
      params[name] === undefined ? placeholder : String(params[name]),
    );
  }

  setLocale(code: string): void {
    if (!isLocale(code) || code === this.locale()) return;
    this.activeLocale.set(code);
    this.applyHtmlAttributes(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // The language still changes for the current visit when storage is unavailable.
    }
  }

  private applyHtmlAttributes(locale: Locale): void {
    this.document.documentElement.lang = locale;
    this.document.documentElement.dir = LANGUAGES[locale].dir;
  }

  private readInitialLocale(): Locale {
    if (!this.isBrowser) return DEFAULT_LOCALE;

    const locale = this.readStoredLocale() ?? this.detectBrowserLocale();
    this.applyHtmlAttributes(locale);
    return locale;
  }

  private readStoredLocale(): Locale | undefined {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored && isLocale(stored) ? stored : undefined;
    } catch {
      return undefined;
    }
  }

  private detectBrowserLocale(): Locale {
    const preferences = navigator.languages.length ? navigator.languages : [navigator.language];
    for (const preference of preferences) {
      try {
        const locale = matchLocale(preference);
        if (locale) return locale;
      } catch {
        // Ignore malformed language tags and keep checking the browser's preferences.
      }
    }
    return DEFAULT_LOCALE;
  }
}
