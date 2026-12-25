import { Check, Copy, Download, Upload, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { buildExportCatalogJson } from '../lib/defaults';
import { buildFirestoreRestUrl, FIREBASE_META } from '../lib/firebase';
import {
  generateAutoSyncWorkerSnippet,
  generateCloudflareWorkerSnippet,
} from '../lib/generators';
import { isValidHttpsUrl, slugifyGameId } from '../lib/validation';
import type { CatalogRecord, GameCategory, GameOrientation, GameRecord } from '../types/catalog';

interface CatalogJsonModalProps {
  open: boolean;
  catalog: CatalogRecord;
  games: GameRecord[];
  isCloudMode: boolean;
  onClose: () => void;
  onImportGames: (games: GameRecord[]) => Promise<void>;
}

const VALID_CATEGORIES: GameCategory[] = ['arcade', 'puzzle', 'casual', 'action', 'board', 'sports'];
const VALID_ORIENTATIONS: GameOrientation[] = ['portrait', 'landscape', 'any'];

export function CatalogJsonModal({
  open,
  catalog,
  games,
  isCloudMode,
  onClose,
  onImportGames,
}: CatalogJsonModalProps) {
  const [subTab, setSubTab] = useState<'json' | 'autosync' | 'worker' | 'import'>('json');
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState('');
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const jsonText = useMemo(
    () => JSON.stringify(buildExportCatalogJson(catalog, games), null, 2),
    [catalog, games],
  );

  const workerText = useMemo(
    () => generateCloudflareWorkerSnippet(jsonText),
    [jsonText],
  );

  const autoSyncWorkerText = useMemo(
    () =>
      generateAutoSyncWorkerSnippet({
        projectId: FIREBASE_META.projectId,
        databaseId: FIREBASE_META.databaseId,
        catalogId: catalog.id,
      }),
    [catalog.id],
  );

  const restUrl = useMemo(() => buildFirestoreRestUrl(catalog.id), [catalog.id]);

  if (!open) return null;

  const activeText =
    subTab === 'autosync'
      ? autoSyncWorkerText
      : subTab === 'worker'
        ? workerText
        : jsonText;

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  };

  const handleImportSubmit = async () => {
    setImportMessage(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(importText);
    } catch {
      setImportMessage('Format JSON tidak valid. Periksa kembali tanda koma atau kutip.');
      return;
    }

    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { games?: unknown[] }).games)
        ? (parsed as { games: unknown[] }).games
        : null;

    if (!list || list.length === 0) {
      setImportMessage('Tidak menemukan array "games" yang berisi data.');
      return;
    }

    const normalized: GameRecord[] = [];
    for (let i = 0; i < list.length; i++) {
      const raw = list[i] as Record<string, unknown>;
      const url = typeof raw?.url === 'string' ? raw.url.trim() : '';
      const title = typeof raw?.title === 'string' ? raw.title.trim() : '';
      const id = slugifyGameId(typeof raw?.id === 'string' && raw.id ? raw.id : title);
      if (!id || !title || !isValidHttpsUrl(url)) continue;

      const cat = VALID_CATEGORIES.includes(raw?.category as GameCategory)
        ? (raw.category as GameCategory)
        : 'casual';
      const ori = VALID_ORIENTATIONS.includes(raw?.orientation as GameOrientation)
        ? (raw.orientation as GameOrientation)
        : 'portrait';

      normalized.push({
        id,
        ownerId: catalog.ownerId,
        catalogId: catalog.id,
        title: title.slice(0, 80),
        description: typeof raw?.description === 'string' ? raw.description.slice(0, 280) : '',
        url: url.slice(0, 500),
        thumbnail: typeof raw?.thumbnail === 'string' ? raw.thumbnail.slice(0, 500) : '',
        category: cat,
        orientation: ori,
        version: typeof raw?.version === 'string' && raw.version ? raw.version.slice(0, 24) : '1.0.0',
        minAppVersion: Number.isInteger(raw?.minAppVersion) ? Math.max(1, Number(raw.minAppVersion)) : 1,
        enabled: raw?.enabled === undefined ? true : Boolean(raw.enabled),
        featured: Boolean(raw?.featured),
        sortOrder: Number.isInteger(raw?.sortOrder) ? Math.max(0, Number(raw.sortOrder)) : i,
      });
    }

    if (normalized.length === 0) {
      setImportMessage('Tidak ada entri valid (setiap game butuh id/title dan url https://).');
      return;
    }

    setImporting(true);
    try {
      await onImportGames(normalized);
      setImportMessage(`Berhasil mengimpor ${normalized.length} game ke katalog.`);
      setImportText('');
    } catch (err) {
      setImportMessage(err instanceof Error ? err.message : 'Gagal mengimpor game.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl shadow-sm my-8 flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="export-modal-title" className="text-base font-semibold text-slate-900">
            Export & Hosting catalog.json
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

        <div className="px-6 pt-4 pb-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setSubTab('json')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'json' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              catalog.json
            </button>
            <button
              type="button"
              onClick={() => setSubTab('autosync')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'autosync' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Worker Auto-Sync
            </button>
            <button
              type="button"
              onClick={() => setSubTab('worker')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'worker' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Worker Statis
            </button>
            <button
              type="button"
              onClick={() => setSubTab('import')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'import' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Impor JSON
            </button>
          </div>

          {subTab !== 'import' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(activeText)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Tersalin' : 'Salin'}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownload(
                    subTab === 'json' ? 'catalog.json' : 'worker.js',
                    activeText,
                    subTab === 'json' ? 'application/json' : 'application/javascript',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh {subTab === 'json' ? 'catalog.json' : 'worker.js'}
              </button>
            </div>
          )}
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {subTab === 'import' ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Tempel isi file <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">catalog.json</code> lama atau array game untuk menambah banyak game sekaligus.
              </p>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={10}
                placeholder='{"games": [{"id": "new-game", "title": "New Game", "url": "https://..."}]}'
                className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              {importMessage && (
                <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  {importMessage}
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={importing || !importText.trim()}
                  onClick={handleImportSubmit}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  {importing ? 'Mengimpor...' : 'Proses Impor'}
                </button>
              </div>
            </div>
          ) : (
            <>
              {subTab === 'autosync' && (
                <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 text-xs text-slate-600 leading-relaxed">
                  <strong className="text-slate-900">Cukup deploy 1x ke Cloudflare Worker.</strong>{' '}
                  {isCloudMode
                    ? `Worker ini langsung membaca katalog cloud "${catalog.id}" dari Firestore. Pastikan "Publikasikan untuk Android" aktif di Pengaturan.`
                    : 'Klik Masuk Google dulu di header agar Gabut Studio menyimpan game ke Cloud Firestore dan menampilkan ID katalog cloud Anda di sini.'}
                </div>
              )}

              <pre className="p-4 bg-slate-950 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed">
                {activeText}
              </pre>

              {isCloudMode && catalog.isPublic && subTab === 'json' && (
                <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-700">
                      Endpoint Cloud Firestore REST (Publik)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(restUrl)}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap"
                    >
                      Salin URL
                    </button>
                  </div>
                  <p className="text-xs font-mono text-slate-600 break-all">{restUrl}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
