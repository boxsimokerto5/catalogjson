import { RefreshCw, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { extractHostname, sanitizeDomainList } from '../lib/validation';
import type { CatalogRecord, GameRecord } from '../types/catalog';

interface CatalogSettingsDrawerProps {
  open: boolean;
  catalog: CatalogRecord;
  games: GameRecord[];
  onClose: () => void;
  onSave: (patch: {
    name: string;
    schemaVersion: number;
    baseUrl: string;
    sdkUrl: string;
    minAppVersion: number;
    allowedDomains: string[];
    isPublic: boolean;
  }) => Promise<void>;
}

export function CatalogSettingsDrawer({
  open,
  catalog,
  games,
  onClose,
  onSave,
}: CatalogSettingsDrawerProps) {
  const [name, setName] = useState(catalog.name);
  const [schemaVersion, setSchemaVersion] = useState(catalog.schemaVersion);
  const [baseUrl, setBaseUrl] = useState(catalog.baseUrl);
  const [sdkUrl, setSdkUrl] = useState(catalog.sdkUrl);
  const [minAppVersion, setMinAppVersion] = useState(catalog.minAppVersion);
  const [domainsText, setDomainsText] = useState(catalog.allowedDomains.join('\n'));
  const [isPublic, setIsPublic] = useState(catalog.isPublic);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setName(catalog.name);
    setSchemaVersion(catalog.schemaVersion);
    setBaseUrl(catalog.baseUrl);
    setSdkUrl(catalog.sdkUrl);
    setMinAppVersion(catalog.minAppVersion);
    setDomainsText(catalog.allowedDomains.join('\n'));
    setIsPublic(catalog.isPublic);
  }, [open, catalog]);

  if (!open) return null;

  const handleAutoDetectDomains = () => {
    const detected: string[] = [];
    for (const g of games) {
      const host = extractHostname(g.url);
      if (host) detected.push(host);
    }
    const baseHost = extractHostname(baseUrl);
    if (baseHost) detected.push(baseHost);
    const merged = sanitizeDomainList([...domainsText.split('\n'), ...detected]);
    setDomainsText(merged.join('\n'));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama katalog wajib diisi.');
      return;
    }
    const domains = sanitizeDomainList(domainsText.split(/[\n,]+/));
    setError(null);
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        schemaVersion: Math.max(1, Number(schemaVersion) || 1),
        baseUrl: baseUrl.trim(),
        sdkUrl: sdkUrl.trim(),
        minAppVersion: Math.max(1, Number(minAppVersion) || 1),
        allowedDomains: domains,
        isPublic,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-drawer-title"
    >
      <div className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="settings-drawer-title" className="text-base font-semibold text-slate-900">
            Pengaturan Katalog
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Nama Katalog</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              required
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Base URL Hosting</span>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              maxLength={300}
              placeholder="https://game.gabutgame.my.id"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">URL Mini SDK (gabut-sdk.js)</span>
            <input
              type="text"
              value={sdkUrl}
              onChange={(e) => setSdkUrl(e.target.value)}
              maxLength={300}
              placeholder="https://game.gabutgame.my.id/sdk/gabut-sdk.js"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Schema Version</span>
              <input
                type="number"
                min={1}
                max={100}
                value={schemaVersion}
                onChange={(e) => setSchemaVersion(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Min. App Version</span>
              <input
                type="number"
                min={1}
                max={100000}
                value={minAppVersion}
                onChange={(e) => setMinAppVersion(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">
                Whitelist Domain WebView (satu per baris)
              </span>
              <button
                type="button"
                onClick={handleAutoDetectDomains}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Deteksi otomatis
              </button>
            </div>
            <textarea
              value={domainsText}
              onChange={(e) => setDomainsText(e.target.value)}
              rows={5}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            <p className="text-xs text-slate-500">
              Android WebView hanya mengizinkan navigasi ke hostname di daftar ini (maks. 25).
            </p>
          </div>

          <label className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="space-y-0.5">
              <span className="block text-sm font-medium text-slate-900">Publikasikan untuk Android</span>
              <span className="block text-xs text-slate-600">
                Izinkan aplikasi Android membaca katalog ini tanpa login lewat Firestore REST API.
              </span>
            </span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
