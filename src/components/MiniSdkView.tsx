import { Check, Copy, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  generateHtmlIntegrationSnippet,
  generateMiniSdkJs,
} from '../lib/generators';
import type { CatalogRecord, GameRecord } from '../types/catalog';

interface MiniSdkViewProps {
  catalog: CatalogRecord;
  games: GameRecord[];
  bridgeName: string;
  onChangeBridgeName: (name: string) => void;
}

const SDK_METHODS = [
  { name: 'init({ gameId })', desc: 'Inisialisasi SDK dan deteksi apakah game berjalan di dalam Android WebView.' },
  { name: 'ready()', desc: 'Memberi tahu Android bahwa aset selesai dimuat sehingga loading screen bisa ditutup.' },
  { name: 'saveScore(score)', desc: 'Menyimpan skor ke SharedPreferences Android (atau localStorage di browser).' },
  { name: 'getHighScore()', desc: 'Mengambil skor tertinggi tersimpan untuk game aktif.' },
  { name: 'showAd(type)', desc: 'Meminta iklan "interstitial" atau "rewarded" ke host Android (AdMob).' },
  { name: 'vibrate(ms)', desc: 'Memicu getar perangkat (dibatasi aman 10–500 ms).' },
  { name: 'storage.set / get', desc: 'Simpan & baca progres game (level, koin, pengaturan) lintas sesi.' },
  { name: 'on(event, fn)', desc: 'Menerima event native: pause, resume, adRewarded, adClosed, close.' },
  { name: 'close()', desc: 'Menutup layar WebView dan kembali ke daftar katalog Android.' },
] as const;

export function MiniSdkView({
  catalog,
  games,
  bridgeName,
  onChangeBridgeName,
}: MiniSdkViewProps) {
  const [selectedGameId, setSelectedGameId] = useState(games[0]?.id || 'bubble-shooter');
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

  const sdkCode = useMemo(() => generateMiniSdkJs(bridgeName), [bridgeName]);
  const htmlSnippet = useMemo(
    () => generateHtmlIntegrationSnippet(selectedGameId, catalog.sdkUrl),
    [selectedGameId, catalog.sdkUrl],
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(id);
      setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      setCopiedTarget(null);
    }
  };

  const handleDownloadSdk = () => {
    const blob = new Blob([sdkCode], { type: 'application/javascript' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'gabut-sdk.js';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Zero-dependency JavaScript bridge · Kompatibel WebView & browser biasa
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Gabut Mini SDK
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 bg-white border border-slate-300 rounded-lg px-3 py-1.5">
            <span>Bridge:</span>
            <input
              type="text"
              value={bridgeName}
              onChange={(e) => onChangeBridgeName(e.target.value)}
              className="w-28 font-mono text-xs text-slate-900 focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => handleCopy('sdk', sdkCode)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedTarget === 'sdk' ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            {copiedTarget === 'sdk' ? 'Tersalin' : 'Salin SDK'}
          </button>
          <button
            type="button"
            onClick={handleDownloadSdk}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Unduh gabut-sdk.js
          </button>
        </div>
      </div>

      {/* API Reference Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Referensi API</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 px-6 w-56">Method</th>
                <th className="py-3 px-6">Fungsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {SDK_METHODS.map((m) => (
                <tr key={m.name}>
                  <td className="py-3 px-6 font-mono text-xs text-slate-900 whitespace-nowrap">
                    GabutSDK.{m.name}
                  </td>
                  <td className="py-3 px-6 text-slate-600">{m.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* HTML game integration snippet */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Cara Pasang di Game HTML5
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih game untuk membuat potongan kode integrasi siap tempel.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Pilih game untuk snippet HTML"
              value={selectedGameId}
              onChange={(e) => setSelectedGameId(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title} ({g.id})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => handleCopy('html', htmlSnippet)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedTarget === 'html' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedTarget === 'html' ? 'Tersalin' : 'Salin'}
            </button>
          </div>
        </div>
        <pre className="p-5 bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
          {htmlSnippet}
        </pre>
      </section>

      {/* Full gabut-sdk.js source */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Source Code gabut-sdk.js</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unggah file ini ke hosting Anda, lalu cocokkan URL-nya di Pengaturan Katalog.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {sdkCode.split('\n').length} baris
          </span>
        </div>
        <pre className="p-5 bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto max-h-[420px] leading-relaxed">
          {sdkCode}
        </pre>
      </section>
    </div>
  );
}
