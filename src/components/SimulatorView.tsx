import {
  ArrowLeft,
  ExternalLink,
  RotateCw,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { extractHostname } from '../lib/validation';
import type { BridgeLogEntry, CatalogRecord, GameRecord } from '../types/catalog';

interface SimulatorViewProps {
  catalog: CatalogRecord;
  games: GameRecord[];
  selectedGameId: string;
  onSelectGame: (gameId: string) => void;
}

function nowLabel(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function SimulatorView({
  catalog,
  games,
  selectedGameId,
  onSelectGame,
}: SimulatorViewProps) {
  const activeGame = useMemo(
    () => games.find((g) => g.id === selectedGameId) || games[0] || null,
    [games, selectedGameId],
  );

  const [mode, setMode] = useState<'iframe' | 'harness'>('iframe');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(
    activeGame?.orientation === 'landscape' ? 'landscape' : 'portrait',
  );
  const [reloadKey, setReloadKey] = useState(0);
  const [simulatedScore, setSimulatedScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [logs, setLogs] = useState<BridgeLogEntry[]>([]);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!activeGame) return;
    setOrientation(activeGame.orientation === 'landscape' ? 'landscape' : 'portrait');
    const saved = Number(localStorage.getItem(`gabut_sim_hs_${activeGame.id}`) || '0');
    setHighScore(saved);
    setSimulatedScore(0);
  }, [activeGame]);

  const appendLog = (
    direction: BridgeLogEntry['direction'],
    method: string,
    payload: string,
  ) => {
    setLogs((prev) => [
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: nowLabel(),
        direction,
        method,
        payload,
      },
      ...prev.slice(0, 49),
    ]);
  };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (data && data.source === 'gabut-sdk' && data.method) {
        appendLog(
          'game->android',
          String(data.method),
          JSON.stringify(data.payload || {}),
        );
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const domainHost = activeGame ? extractHostname(activeGame.url) : null;
  const isDomainWhitelisted = domainHost
    ? catalog.allowedDomains.some((d) => domainHost === d || domainHost.endsWith(`.${d}`))
    : false;

  const sendNativeEvent = (eventName: string, detail = {}) => {
    const payload = { gameId: activeGame?.id || 'unknown', ...detail };
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { source: 'gabut-android', event: eventName, payload },
        '*',
      );
    }
    appendLog('android->game', `dispatch('${eventName}')`, JSON.stringify(payload));
  };

  const simulateSdkCall = (method: string) => {
    const gid = activeGame?.id || 'unknown';
    if (method === 'ready') {
      appendLog('game->android', 'ready', `gameId="${gid}" (loading screen ditutup)`);
    } else if (method === 'saveScore') {
      const nextScore = simulatedScore + 150;
      setSimulatedScore(nextScore);
      const best = Math.max(highScore, nextScore);
      setHighScore(best);
      localStorage.setItem(`gabut_sim_hs_${gid}`, String(best));
      appendLog(
        'game->android',
        'saveScore',
        `gameId="${gid}", score=${nextScore} (best=${best})`,
      );
    } else if (method === 'showAd:rewarded') {
      appendLog('game->android', 'showAd', `type="rewarded", gameId="${gid}"`);
      setTimeout(() => sendNativeEvent('adRewarded', { reward: 'extra_life' }), 350);
    } else if (method === 'showAd:interstitial') {
      appendLog('game->android', 'showAd', `type="interstitial", gameId="${gid}"`);
      setTimeout(() => sendNativeEvent('adClosed'), 350);
    } else if (method === 'vibrate') {
      appendLog('game->android', 'vibrate', 'duration=50ms');
    } else if (method === 'close') {
      appendLog('game->android', 'close', `gameId="${gid}" (kembali ke daftar game)`);
    }
  };

  if (!activeGame) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
        <h1 className="text-lg font-semibold text-slate-900">Belum ada game untuk diuji</h1>
        <p className="text-sm text-slate-600">
          Tambahkan minimal satu game di tab Katalog untuk membuka simulator WebView.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Uji tampilan layar & komunikasi JavascriptInterface
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Simulator WebView Android
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Pilih game"
            value={activeGame.id}
            onChange={(e) => onSelectGame(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          >
            {games.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('iframe')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                mode === 'iframe' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Live WebView
            </button>
            <button
              type="button"
              onClick={() => setMode('harness')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                mode === 'harness' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Test Bridge
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
        {/* Android device viewport */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center gap-4">
          <div className="w-full flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
              <span className="font-mono truncate max-w-[260px] sm:max-w-sm">
                {activeGame.url}
              </span>
              <span aria-hidden="true">·</span>
              <span className={isDomainWhitelisted ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                {isDomainWhitelisted ? 'Domain diwhitelist' : 'Belum diwhitelist'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setOrientation((prev) => (prev === 'portrait' ? 'landscape' : 'portrait'))
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" />
                {orientation === 'portrait' ? 'Portrait' : 'Landscape'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setReloadKey((k) => k + 1);
                  appendLog('system', 'reload', `Memuat ulang ${activeGame.id}`);
                }}
                aria-label="Muat ulang WebView"
                className="p-1.5 text-slate-600 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <a
                href={activeGame.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Tab baru
              </a>
            </div>
          </div>

          <div
            className={`relative bg-slate-900 rounded-[28px] p-2.5 border border-slate-700 shadow-sm transition-all duration-200 ${
              orientation === 'portrait'
                ? 'w-full max-w-[340px] aspect-[9/16]'
                : 'w-full max-w-[680px] aspect-[16/9]'
            }`}
          >
            <div className="w-full h-full bg-slate-950 rounded-[18px] overflow-hidden flex flex-col">
              <div className="h-7 px-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-300 shrink-0">
                <button
                  type="button"
                  onClick={() => simulateSdkCall('close')}
                  className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" />
                  Kembali
                </button>
                <span className="truncate max-w-[160px] font-medium">{activeGame.title}</span>
                <span className="font-mono text-slate-400 tabular-nums">v{activeGame.version}</span>
              </div>

              {mode === 'iframe' ? (
                <iframe
                  key={`${activeGame.id}-${reloadKey}`}
                  ref={iframeRef}
                  src={activeGame.url}
                  title={activeGame.title}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                  allow="autoplay; fullscreen"
                  className="w-full flex-1 bg-slate-950 border-0"
                />
              ) : (
                <div className="flex-1 p-5 flex flex-col justify-between bg-slate-950 text-slate-100">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-400 font-mono">
                      window.GabutSDK · gameId: {activeGame.id}
                    </p>
                    <h2 className="text-lg font-semibold">{activeGame.title}</h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Tekan tombol di bawah untuk menguji alur komunikasi dua arah antara HTML5 game dan Android WebView.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 py-4 border-y border-slate-800">
                    <div>
                      <p className="text-xs text-slate-400">Skor Sesi</p>
                      <p className="text-2xl font-mono font-semibold tabular-nums">
                        {simulatedScore}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Skor Tertinggi</p>
                      <p className="text-2xl font-mono font-semibold text-emerald-400 tabular-nums">
                        {highScore}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => simulateSdkCall('ready')}
                      className="px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer transition-colors"
                    >
                      ready()
                    </button>
                    <button
                      type="button"
                      onClick={() => simulateSdkCall('saveScore')}
                      className="px-3 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer transition-colors"
                    >
                      saveScore(+150)
                    </button>
                    <button
                      type="button"
                      onClick={() => simulateSdkCall('showAd:rewarded')}
                      className="px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer transition-colors"
                    >
                      showAd(rewarded)
                    </button>
                    <button
                      type="button"
                      onClick={() => simulateSdkCall('vibrate')}
                      className="px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer transition-colors"
                    >
                      vibrate(50)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {mode === 'iframe' && (
            <p className="text-xs text-slate-500 text-center max-w-md">
              Jika game eksternal memblokir embedding iframe (X-Frame-Options), gunakan tombol Tab Baru atau pindah ke mode Test Bridge untuk simulasi SDK.
            </p>
          )}
        </section>

        {/* Bridge control panel & event log */}
        <aside className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          <div className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Event Native (Android ke Game)
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => sendNativeEvent('pause')}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Kirim pause
              </button>
              <button
                type="button"
                onClick={() => sendNativeEvent('resume')}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Kirim resume
              </button>
              <button
                type="button"
                onClick={() => sendNativeEvent('adRewarded', { reward: 'coins' })}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
              >
                adRewarded
              </button>
              <button
                type="button"
                onClick={() => simulateSdkCall('showAd:interstitial')}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Uji Interstitial
              </button>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Log Bridge</h2>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLogs([])}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Bersihkan
                </button>
              )}
            </div>

            {logs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Belum ada panggilan SDK. Uji tombol di atas atau di mode Test Bridge.
              </p>
            ) : (
              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span
                        className={`font-medium ${
                          entry.direction === 'game->android'
                            ? 'text-blue-700'
                            : entry.direction === 'android->game'
                              ? 'text-emerald-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {entry.direction}
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {entry.timestamp}
                      </span>
                    </div>
                    <p className="text-xs font-mono font-medium text-slate-900">
                      {entry.method}
                    </p>
                    <p className="text-[11px] font-mono text-slate-600 break-all">
                      {entry.payload}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
