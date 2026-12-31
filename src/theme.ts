import { getBrowserStorage } from './storage';

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'noahs_snowcones_theme_v1';

export function loadTheme(
  storage: Pick<Storage, 'getItem'> | undefined = getBrowserStorage(),
  prefersDark?: boolean,
): ThemeMode {
  if (storage) {
    try {
      const saved = storage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
  }
  if (typeof prefersDark === 'boolean') {
    return prefersDark ? 'dark' : 'light';
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function saveTheme(
  theme: ThemeMode,
  storage: Pick<Storage, 'setItem'> | undefined = getBrowserStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
