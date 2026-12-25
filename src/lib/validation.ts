import type { GameCategory, GameOrientation } from '../types/catalog';

// Synced verbatim with firebase-blueprint.json and firestore.rules
export const VALIDATION_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  slugPattern: /^[a-z0-9-]+$/,
  versionPattern: /^[a-zA-Z0-9.-]+$/,
  catalogNameMax: 80,
  baseUrlMax: 300,
  sdkUrlMax: 300,
  allowedDomainsMax: 25,
  domainMax: 120,
  gameIdMax: 64,
  gameTitleMax: 80,
  gameDescriptionMax: 280,
  gameUrlMin: 8,
  gameUrlMax: 500,
  thumbnailMax: 500,
  versionMax: 24,
  minAppVersionMax: 100000,
  sortOrderMax: 10000,
  schemaVersionMax: 100,
} as const;

export const GAME_CATEGORIES: ReadonlyArray<{ value: GameCategory; label: string }> = [
  { value: 'arcade', label: 'Arcade' },
  { value: 'puzzle', label: 'Puzzle' },
  { value: 'casual', label: 'Casual' },
  { value: 'action', label: 'Aksi' },
  { value: 'board', label: 'Papan' },
  { value: 'sports', label: 'Olahraga' },
];

export const GAME_ORIENTATIONS: ReadonlyArray<{ value: GameOrientation; label: string }> = [
  { value: 'portrait', label: 'Portrait' },
  { value: 'landscape', label: 'Landscape' },
  { value: 'any', label: 'Fleksibel' },
];

export function slugifyGameId(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, VALIDATION_LIMITS.gameIdMax);
}

export function extractHostname(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}

export function isValidHttpsUrl(url: string): boolean {
  if (!url || /\s/.test(url)) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function isValidOptionalThumbnail(val: string): boolean {
  if (val.length === 0) return true;
  if (val.length > VALIDATION_LIMITS.thumbnailMax) return false;
  if (val.startsWith('https://')) return isValidHttpsUrl(val);
  return /^\/[a-zA-Z0-9_\-./]+$/.test(val);
}

export function sanitizeDomainList(domains: string[]): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of domains) {
    const d = raw.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    if (d && d.length <= VALIDATION_LIMITS.domainMax && !seen.has(d)) {
      seen.add(d);
      cleaned.push(d);
      if (cleaned.length >= VALIDATION_LIMITS.allowedDomainsMax) break;
    }
  }
  return cleaned;
}

export function validateGameDraft(draft: {
  id: string;
  title: string;
  description: string;
  url: string;
  thumbnail: string;
  version: string;
  minAppVersion: number;
  sortOrder: number;
}): string | null {
  if (!draft.id || !VALIDATION_LIMITS.slugPattern.test(draft.id) || draft.id.length > VALIDATION_LIMITS.gameIdMax) {
    return 'ID game harus berupa huruf kecil, angka, atau tanda hubung (maks. 64 karakter).';
  }
  if (!draft.title.trim() || draft.title.trim().length > VALIDATION_LIMITS.gameTitleMax) {
    return 'Judul game wajib diisi (maks. 80 karakter).';
  }
  if (draft.description.length > VALIDATION_LIMITS.gameDescriptionMax) {
    return 'Deskripsi maksimal 280 karakter.';
  }
  if (
    draft.url.trim().length < VALIDATION_LIMITS.gameUrlMin ||
    draft.url.trim().length > VALIDATION_LIMITS.gameUrlMax ||
    !isValidHttpsUrl(draft.url.trim())
  ) {
    return 'URL game wajib menggunakan https:// yang valid tanpa spasi.';
  }
  if (!isValidOptionalThumbnail(draft.thumbnail.trim())) {
    return 'URL thumbnail harus diawali https:// atau path lokal /src/assets/...';
  }
  if (
    !draft.version.trim() ||
    draft.version.trim().length > VALIDATION_LIMITS.versionMax ||
    !VALIDATION_LIMITS.versionPattern.test(draft.version.trim())
  ) {
    return 'Versi hanya boleh berisi huruf, angka, titik, atau tanda hubung.';
  }
  if (!Number.isInteger(draft.minAppVersion) || draft.minAppVersion < 1 || draft.minAppVersion > VALIDATION_LIMITS.minAppVersionMax) {
    return 'Minimal versi aplikasi harus bilangan bulat 1–100000.';
  }
  if (!Number.isInteger(draft.sortOrder) || draft.sortOrder < 0 || draft.sortOrder > VALIDATION_LIMITS.sortOrderMax) {
    return 'Urutan tampil harus bilangan bulat 0–10000.';
  }
  return null;
}
