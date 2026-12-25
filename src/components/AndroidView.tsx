import { Check, Copy, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { generateAndroidSnippets } from '../lib/generators';
import type { AndroidGenConfig, CatalogRecord } from '../types/catalog';

interface AndroidViewProps {
  catalog: CatalogRecord;
  bridgeName: string;
  onChangeBridgeName: (name: string) => void;
}

export function AndroidView({
  catalog,
  bridgeName,
  onChangeBridgeName,
}: AndroidViewProps) {
  const defaultCatalogUrl = catalog.baseUrl
    ? `${catalog.baseUrl.replace(/\/+$/, '')}/catalog.json`
    : 'https://game.gabutgame.my.id/catalog.json';

  const [packageName, setPackageName] = useState('com.gabut.launcher');
  const [catalogUrl, setCatalogUrl] = useState(defaultCatalogUrl);
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const config: AndroidGenConfig = {
    packageName,
    bridgeName,
    catalogUrl,
  };

  const files = useMemo(
    () => generateAndroidSnippets(config, catalog.allowedDomains),
    [packageName, bridgeName, catalogUrl, catalog.allowedDomains],
  );

  const activeFile = files[activeFileIdx] || files[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeFile.code], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = activeFile.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="text-xs font-medium text-slate-500">
          Kotlin + Jetpack Compose WebView · Otomatis memakai whitelist domain katalog
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Integrasi Proyek Android
        </h1>
      </div>

      {/* Config controls */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-700">Package Name Android</span>
          <input
            type="text"
            value={packageName}
            onChange={(e) => setPackageName(e.target.value)}
            placeholder="com.gabut.launcher"
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-700">Nama JavascriptInterface</span>
          <input
            type="text"
            value={bridgeName}
            onChange={(e) => onChangeBridgeName(e.target.value)}
            placeholder="GabutAndroid"
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-700">URL Publik catalog.json</span>
          <input
            type="url"
            value={catalogUrl}
            onChange={(e) => setCatalogUrl(e.target.value)}
            placeholder="https://game.gabutgame.my.id/catalog.json"
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </label>
      </section>

      {/* Code file viewer */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {files.map((f, idx) => (
              <button
                key={f.filename}
                type="button"
                onClick={() => setActiveFileIdx(idx)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeFileIdx === idx
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.filename}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? 'Tersalin' : 'Salin'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh
            </button>
          </div>
        </div>

        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
          {activeFile.description}
        </div>

        <pre className="p-5 bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto max-h-[520px] leading-relaxed">
          {activeFile.code}
        </pre>
      </section>

      {/* Setup checklist */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Checklist AndroidManifest.xml
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-600">
          <div className="space-y-1">
            <p className="font-medium text-slate-900">01. Izin Internet</p>
            <p className="text-xs leading-relaxed">
              Tambahkan <code className="font-mono bg-slate-100 px-1 rounded">INTERNET</code> dan <code className="font-mono bg-slate-100 px-1 rounded">VIBRATE</code> di manifest.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-medium text-slate-900">02. Config Changes</p>
            <p className="text-xs leading-relaxed">
              Set <code className="font-mono bg-slate-100 px-1 rounded">orientation|screenSize</code> pada Activity agar game tidak reload saat layar berputar.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-medium text-slate-900">03. Whitelist Domain</p>
            <p className="text-xs leading-relaxed">
              {catalog.allowedDomains.length} domain aktif otomatis dimasukkan ke <code className="font-mono bg-slate-100 px-1 rounded">defaultAllowedDomains</code>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
