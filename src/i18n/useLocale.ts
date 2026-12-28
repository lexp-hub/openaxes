import { create } from 'zustand';

export type Locale = 'en' | 'it';

const LOCALE_STORAGE_KEY = 'openaxes_locale_v1';

interface LocaleState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  hydrateLocale: () => void;
}

function applyLocaleAttr(locale: Locale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
}

export const useLocaleStore = create<LocaleState>((set, get) => ({
  locale: 'en',

  setLocale: (locale) => {
    applyLocaleAttr(locale);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
      } catch {
        // Ignore storage errors
      }
    }
    set({ locale });
  },

  toggleLocale: () => {
    const next: Locale = get().locale === 'en' ? 'it' : 'en';
    get().setLocale(next);
  },

  hydrateLocale: () => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (saved === 'en' || saved === 'it') {
        applyLocaleAttr(saved);
        if (get().locale !== saved) {
          set({ locale: saved });
        }
      } else {
        applyLocaleAttr(get().locale);
      }
    } catch {
      applyLocaleAttr(get().locale);
    }
  },
}));
