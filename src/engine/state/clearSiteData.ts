import { clearArchiveTestResults } from '@/engine/catalog/history';
import { useOpenAxesStore } from '@/engine/state/store';

const PRESERVED_LOCAL_KEYS = new Set([
  'openaxes_theme_v1',
  'openaxes_locale_v1',
]);

/**
 * Resets the active evaluation, clears all saved OpenAxes test data and cache
 * entries from browser storage, while keeping the user's chosen theme & language.
 */
export function clearAllSiteData(): void {
  useOpenAxesStore.getState().resetSession();
  clearArchiveTestResults();

  if (typeof window === 'undefined') return;

  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('openaxes_') && !PRESERVED_LOCAL_KEYS.has(key)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }

  try {
    window.sessionStorage.clear();
  } catch {
    // Ignore sessionStorage errors
  }

  try {
    if ('caches' in window && window.caches && typeof window.caches.keys === 'function') {
      void window.caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => window.caches.delete(k))))
        .catch(() => undefined);
    }
  } catch {
    // Ignore Cache Storage errors
  }
}
