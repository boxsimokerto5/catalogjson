import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { AndroidView } from './components/AndroidView';
import { CatalogJsonModal } from './components/CatalogJsonModal';
import { CatalogSettingsDrawer } from './components/CatalogSettingsDrawer';
import { CatalogView } from './components/CatalogView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameEditorModal } from './components/GameEditorModal';
import { MiniSdkView } from './components/MiniSdkView';
import { SimulatorView } from './components/SimulatorView';
import { ThumbnailGeneratorModal } from './components/ThumbnailGeneratorModal';
import { TopBar } from './components/TopBar';
import {
  createDefaultCatalog,
  createDefaultGames,
  DEFAULT_CATALOG_ID,
} from './lib/defaults';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import { extractHostname, sanitizeDomainList } from './lib/validation';
import {
  deleteGameCloud,
  loadCatalogGames,
  loadUserCatalogs,
  saveGameCloud,
  seedInitialCloudCatalog,
  updateCatalogCloud,
} from './services/catalogService';
import type { ActiveTab, CatalogRecord, GameCategory, GameRecord } from './types/catalog';

const LOCAL_CATALOG_KEY = 'gabut_studio_catalog_v1';
const LOCAL_GAMES_KEY = 'gabut_studio_games_v1';
const SEED_SYNC_FLAG = 'gabut_seed_sync_v14';

function readLocalCatalog(): CatalogRecord {
  try {
    const raw = localStorage.getItem(LOCAL_CATALOG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CatalogRecord;
      if (!localStorage.getItem(SEED_SYNC_FLAG)) {
        const extraHosts = [
          'chess-kingdom.eccko-w9.workers.dev',
          'blockblast-pingguin.eccko-w9.workers.dev',
          'bike-race.eccko-w9.workers.dev',
          'tetris-3d.eccko-w9.workers.dev',
          'ular-tangga-ceria.eccko-w9.workers.dev',
          'dapur-rapi.eccko-w9.workers.dev',
          'zuma-geccko-game.eccko-w9.workers.dev',
          'stack-sort-warung-kelontong.eccko-w9.workers.dev',
          'juragan-angkot.eccko-w9.workers.dev',
          'berburu-aril.eccko-w9.workers.dev',
          'sortir-jamu-3d.eccko-w9.workers.dev',
          'zuma-cosmos-galaksi.pages.dev',
          'canon-crash-3d.eccko-w9.workers.dev',
        ];
        const current = Array.isArray(parsed.allowedDomains) ? parsed.allowedDomains : [];
        parsed.allowedDomains = Array.from(new Set([...current, ...extraHosts])).filter(
          (host) => host !== 'game.gabutgame.my.id',
        );
        if (!parsed.baseUrl || parsed.baseUrl === 'https://game.gabutgame.my.id') {
          parsed.baseUrl = 'https://catalogjson.eccko-w9.workers.dev';
        }
      }
      return parsed;
    }
  } catch {
    // Fallback to default
  }
  return createDefaultCatalog('local');
}

function readLocalGames(): GameRecord[] {
  const defaults = createDefaultGames(DEFAULT_CATALOG_ID, 'local');
  try {
    const raw = localStorage.getItem(LOCAL_GAMES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GameRecord[];
      if (Array.isArray(parsed)) {
        if (!localStorage.getItem(SEED_SYNC_FLAG)) {
          const cleaned = parsed.filter((g) => g.id !== 'jelly-boom');
          for (const id of ['chess-kingdom', 'blockblast-pingguin', 'bike-race', 'tetris-3d', 'ular-tangga-ceria', 'dapur-rapi', 'zuma-geccko-game', 'stack-sort-warung-kelontong', 'juragan-angkot', 'berburu-aril', 'sortir-jamu-3d', 'zuma-cosmos-galaksi', 'canon-crash-3d']) {
            const seed = defaults.find((g) => g.id === id);
            if (seed && !cleaned.some((g) => g.id === id)) {
              cleaned.push(seed);
            }
          }
          localStorage.setItem(SEED_SYNC_FLAG, '1');
          return cleaned;
        }
        return parsed;
      }
    }
  } catch {
    // Fallback to default
  }
  localStorage.setItem(SEED_SYNC_FLAG, '1');
  return defaults;
}

function StudioApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('catalog');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [catalog, setCatalog] = useState<CatalogRecord>(() => readLocalCatalog());
  const [games, setGames] = useState<GameRecord[]>(() => readLocalGames());
  const [loadingData, setLoadingData] = useState(false);
  const [bridgeName, setBridgeName] = useState('GabutAndroid');

  const [selectedSimGameId, setSelectedSimGameId] = useState<string>(
    () => readLocalGames()[0]?.id || 'bubble-shooter',
  );
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingGame, setEditingGame] = useState<GameRecord | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [thumbOpen, setThumbOpen] = useState(false);
  const [thumbInitialGame, setThumbInitialGame] = useState<{
    id: string;
    title: string;
    category: GameCategory;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<GameRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2800);
  };

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load cloud catalog when signed in; revert to local storage otherwise
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setCatalog(readLocalCatalog());
      setGames(readLocalGames());
      return;
    }

    let cancelled = false;
    setLoadingData(true);
    (async () => {
      try {
        const userCatalogs = await loadUserCatalogs(user.uid);
        if (cancelled) return;

        if (userCatalogs.length === 0) {
          const catalogId = `gabut-${user.uid.slice(0, 8)}`;
          const seeded = await seedInitialCloudCatalog(user.uid, catalogId);
          if (cancelled) return;
          setCatalog(seeded.catalog);
          setGames(seeded.games);
          setSelectedSimGameId(seeded.games[0]?.id || '');
          showToast('Katalog cloud dibuat dengan 2 game awal.');
        } else {
          const primary = userCatalogs[0];
          const cloudGames = await loadCatalogGames(primary.id);
          if (cancelled) return;
          setCatalog(primary);
          setGames(cloudGames);
          if (cloudGames[0]) setSelectedSimGameId(cloudGames[0].id);
        }
      } catch (err) {
        console.error(err);
        showToast('Gagal memuat katalog cloud. Periksa izin akun Google Anda.');
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Persist local mode edits
  useEffect(() => {
    if (!user) {
      localStorage.setItem(LOCAL_CATALOG_KEY, JSON.stringify(catalog));
    }
  }, [catalog, user]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem(LOCAL_GAMES_KEY, JSON.stringify(games));
    }
  }, [games, user]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error(err);
      showToast('Login Google dibatalkan atau gagal.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      showToast('Keluar dari akun. Kembali ke mode lokal.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveGame = async (game: GameRecord, isExisting: boolean) => {
    if (user) {
      await saveGameCloud(user.uid, catalog.id, game, isExisting);
    }

    setGames((prev) => {
      const next = isExisting
        ? prev.map((g) => (g.id === game.id ? game : g))
        : [...prev, game];
      return next.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
    });

    // Auto-append new game hostname to allowedDomains if missing
    const host = extractHostname(game.url);
    if (host && !catalog.allowedDomains.includes(host)) {
      const updatedDomains = sanitizeDomainList([...catalog.allowedDomains, host]);
      const nextCatalog = { ...catalog, allowedDomains: updatedDomains };
      setCatalog(nextCatalog);
      if (user) {
        await updateCatalogCloud(catalog.id, {
          name: nextCatalog.name,
          schemaVersion: nextCatalog.schemaVersion,
          baseUrl: nextCatalog.baseUrl,
          sdkUrl: nextCatalog.sdkUrl,
          minAppVersion: nextCatalog.minAppVersion,
          allowedDomains: nextCatalog.allowedDomains,
          isPublic: nextCatalog.isPublic,
        });
      }
    }

    showToast(isExisting ? `"${game.title}" diperbarui.` : `"${game.title}" ditambahkan.`);
  };

  const handleToggleEnabled = async (game: GameRecord) => {
    const toggled: GameRecord = { ...game, enabled: !game.enabled };
    await handleSaveGame(toggled, true);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setConfirmDelete(null);
    if (user) {
      await deleteGameCloud(catalog.id, target.id);
    }
    setGames((prev) => prev.filter((g) => g.id !== target.id));
    showToast(`"${target.title}" dihapus dari katalog.`);
  };

  const handleSaveCatalogSettings = async (patch: {
    name: string;
    schemaVersion: number;
    baseUrl: string;
    sdkUrl: string;
    minAppVersion: number;
    allowedDomains: string[];
    isPublic: boolean;
  }) => {
    if (user) {
      await updateCatalogCloud(catalog.id, patch);
    }
    setCatalog((prev) => ({
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    }));
    showToast('Pengaturan katalog disimpan.');
  };

  const handleImportGames = async (imported: GameRecord[]) => {
    const existingIds = new Set(games.map((g) => g.id));
    const merged = [...games];
    for (const item of imported) {
      const exists = existingIds.has(item.id);
      const record: GameRecord = {
        ...item,
        ownerId: user?.uid || 'local',
        catalogId: catalog.id,
      };
      if (user) {
        await saveGameCloud(user.uid, catalog.id, record, exists);
      }
      if (exists) {
        const idx = merged.findIndex((g) => g.id === record.id);
        if (idx >= 0) merged[idx] = record;
      } else {
        merged.push(record);
        existingIds.add(record.id);
      }
    }
    setGames(merged.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title)));
    showToast(`${imported.length} game berhasil diimpor.`);
  };

  const nextSortOrder = games.length > 0
    ? Math.max(...games.map((g) => g.sortOrder)) + 1
    : 0;

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        authLoading={!authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'catalog' && (
          <CatalogView
            catalog={catalog}
            games={games}
            isCloudMode={Boolean(user)}
            loading={loadingData}
            onAddGame={() => {
              setEditingGame(null);
              setEditorOpen(true);
            }}
            onEditGame={(game) => {
              setEditingGame(game);
              setEditorOpen(true);
            }}
            onDeleteGame={(game) => setConfirmDelete(game)}
            onToggleEnabled={handleToggleEnabled}
            onLaunchSimulator={(game) => {
              setSelectedSimGameId(game.id);
              setActiveTab('simulator');
            }}
            onOpenExport={() => setExportOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenThumbnailGenerator={(game) => {
              setThumbInitialGame(
                game ? { id: game.id, title: game.title, category: game.category } : null,
              );
              setThumbOpen(true);
            }}
          />
        )}

        {activeTab === 'simulator' && (
          <SimulatorView
            catalog={catalog}
            games={games}
            selectedGameId={selectedSimGameId}
            onSelectGame={setSelectedSimGameId}
          />
        )}

        {activeTab === 'sdk' && (
          <MiniSdkView
            catalog={catalog}
            games={games}
            bridgeName={bridgeName}
            onChangeBridgeName={setBridgeName}
          />
        )}

        {activeTab === 'android' && (
          <AndroidView
            catalog={catalog}
            bridgeName={bridgeName}
            onChangeBridgeName={setBridgeName}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Gabut Studio · Pengelola katalog game HTML5 & Mini SDK Android</span>
          <span className="font-mono tabular-nums">Skema v{catalog.schemaVersion}</span>
        </div>
      </footer>

      <GameEditorModal
        open={editorOpen}
        editingGame={editingGame}
        catalogId={catalog.id}
        ownerId={user?.uid || 'local'}
        nextSortOrder={nextSortOrder}
        existingIds={games.map((g) => g.id)}
        onClose={() => setEditorOpen(false)}
        onSave={handleSaveGame}
        onOpenThumbnailGenerator={(draft) => {
          setThumbInitialGame(draft);
          setThumbOpen(true);
        }}
      />

      <ThumbnailGeneratorModal
        open={thumbOpen}
        initialGame={thumbInitialGame}
        games={games}
        onClose={() => setThumbOpen(false)}
      />

      <CatalogJsonModal
        open={exportOpen}
        catalog={catalog}
        games={games}
        isCloudMode={Boolean(user)}
        onClose={() => setExportOpen(false)}
        onImportGames={handleImportGames}
      />

      <CatalogSettingsDrawer
        open={settingsOpen}
        catalog={catalog}
        games={games}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveCatalogSettings}
      />

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">Hapus game?</h2>
            <p className="text-sm text-slate-600">
              Game <span className="font-medium text-slate-900">{confirmDelete.title}</span> akan dihapus dari katalog ini.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-lg shadow-sm"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioApp />
    </ErrorBoundary>
  );
}
