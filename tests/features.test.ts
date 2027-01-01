import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ADMIN_ACCESS_CODE,
  ADMIN_CODE_LENGTH,
  isValidAdminCode,
  sanitizeAdminCodeInput,
} from '../src/adminAuth';
import { SHOP_URL, buildQrMatrix } from '../src/components/ShopQrCode';
import { THEME_STORAGE_KEY, loadTheme, saveTheme } from '../src/theme';

describe('admin access code', () => {
  it('requires code 22 and rejects wrong or blank inputs', () => {
    expect(ADMIN_ACCESS_CODE).toBe('22');
    expect(ADMIN_CODE_LENGTH).toBe(2);
    expect(isValidAdminCode('22')).toBe(true);
    expect(isValidAdminCode(' 22 ')).toBe(true);
    expect(isValidAdminCode('')).toBe(false);
    expect(isValidAdminCode('2')).toBe(false);
    expect(isValidAdminCode('222')).toBe(false);
    expect(isValidAdminCode('00')).toBe(false);
  });

  it('sanitizes admin PIN input to numeric digits up to code length', () => {
    expect(sanitizeAdminCodeInput('22')).toBe('22');
    expect(sanitizeAdminCodeInput('2a2b9')).toBe('22');
    expect(sanitizeAdminCodeInput(' 9 8 7 ')).toBe('98');
    expect(sanitizeAdminCodeInput('abc')).toBe('');
  });
});

describe('theme preference', () => {
  it('saves and loads light/dark theme from storage and falls back to system preference', () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };

    expect(loadTheme(storage, false)).toBe('light');
    expect(loadTheme(storage, true)).toBe('dark');

    saveTheme('dark', storage);
    expect(map.get(THEME_STORAGE_KEY)).toBe('dark');
    expect(loadTheme(storage, false)).toBe('dark');

    saveTheme('light', storage);
    expect(loadTheme(storage, true)).toBe('light');
  });
});

describe('shop QR code matrix', () => {
  it('generates a scannable SVG QR matrix for the live storefront URL', () => {
    expect(SHOP_URL).toBe('https://snowcones.nickweseman.com');
    const matrix = buildQrMatrix(SHOP_URL);
    expect(matrix.size).toBeGreaterThanOrEqual(21);
    expect(matrix.viewBoxSize).toBe(matrix.size + 8);
    expect(matrix.pathData.length).toBeGreaterThan(200);
    expect(matrix.pathData.startsWith('M')).toBe(true);
  });
});

describe('footer game links', () => {
  it('links to TV Quest browser version and Chungie Games in the footer', () => {
    const appSource = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSource).toContain('href="https://tvquest.nickweseman.com/"');
    expect(appSource).toContain('href="https://chungiegames.com/"');
    expect(appSource).toContain('Chungie Games: free games for kids');
    expect(appSource).toContain('rel="noopener noreferrer"');
  });
});
