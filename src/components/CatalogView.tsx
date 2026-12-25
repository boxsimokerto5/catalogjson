import {
  Code2,
  ExternalLink,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Pencil,
  Play,
  Plus,
  Search,
  Settings2,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { GAME_CATEGORIES } from '../lib/validation';
import type { CatalogRecord, GameCategory, GameRecord } from '../types/catalog';
import { GameThumbnail } from './GameThumbnail';

interface CatalogViewProps {
  catalog: CatalogRecord;
  games: GameRecord[];
  isCloudMode: boolean;
  loading: boolean;
  onAddGame: () => void;
  onEditGame: (game: GameRecord) => void;
  onDeleteGame: (game: GameRecord) => void;
  onToggleEnabled: (game: GameRecord) => void;
  onLaunchSimulator: (game: GameRecord) => void;
  onOpenExport: () => void;
  onOpenSettings: () => void;
  onOpenThumbnailGenerator: (game?: GameRecord) => void;
}

export function CatalogView({
  catalog,
  games,
  isCloudMode,
  loading,
  onAddGame,
  onEditGame,
  onDeleteGame,
  onToggleEnabled,
  onLaunchSimulator,
  onOpenExport,
  onOpenSettings,
  onOpenThumbnailGenerator,
}: CatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<GameCategory | 'all'>('all');
  const [layout, setLayout] = useState<'grid' | 'table'>('grid');

  const activeCount = useMemo(() => games.filter((g) => g.enabled).length, [games]);
  const disabledCount = games.length - activeCount;

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter((g) => {
      const matchesCat = categoryFilter === 'all' || g.category === categoryFilter;
      const matchesQuery =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.id.toLowerCase().includes(q) ||
        g.url.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [games, searchQuery, categoryFilter]);

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            {isCloudMode ? 'Tersinkronisasi ke Cloud Firestore' : 'Mode Lokal · Masuk Google untuk sinkronisasi cloud'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {catalog.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings2 className="w-4 h-4" />
            Pengaturan
          </button>
          <button
            type="button"
            onClick={() => onOpenThumbnailGenerator()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImageIcon className="w-4 h-4" />
            Thumbnail
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-4 h-4" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={onAddGame}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Game
          </button>
        </div>
      </div>

      {/* Summary strip — single hairline row, no nested cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 border border-slate-200 bg-white rounded-xl divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <div className="px-5 py-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Total Game</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums">{games.length}</p>
        </div>
        <div className="px-5 py-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Game Aktif</p>
          <p className="text-2xl font-semibold text-emerald-700 tabular-nums">{activeCount}</p>
        </div>
        <div className="px-5 py-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Nonaktif</p>
          <p className="text-2xl font-semibold text-slate-700 tabular-nums">{disabledCount}</p>
        </div>
        <div className="px-5 py-4 space-y-1">
          <p className="text-xs font-medium text-slate-500">Whitelist Domain</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums">
            {catalog.allowedDomains.length}
          </p>
        </div>
      </div>

      {/* Toolbar: search, category segmented filter, layout switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, id, atau domain..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua
            </button>
            {GAME_CATEGORIES.slice(0, 4).map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategoryFilter(cat.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  categoryFilter === cat.value
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setLayout('grid')}
            aria-label="Tampilan grid"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              layout === 'grid' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setLayout('table')}
            aria-label="Tampilan tabel"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              layout === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Loading skeletons */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-slate-100" />
              <div className="p-5 space-y-3">
                <div className="h-4 bg-slate-100 rounded w-1/2" />
                <div className="h-3 bg-slate-100 rounded w-5/6" />
                <div className="h-8 bg-slate-100 rounded w-full mt-4" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            {games.length === 0 ? 'Belum ada game di katalog' : 'Tidak ada game yang cocok'}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {games.length === 0
              ? 'Tambahkan game HTML5 pertama Anda untuk menghasilkan catalog.json siap pakai bagi aplikasi Android.'
              : 'Ubah kata kunci pencarian atau pilih kategori lain.'}
          </p>
          {games.length === 0 && (
            <button
              type="button"
              onClick={onAddGame}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Game Pertama
            </button>
          )}
        </div>
      ) : layout === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGames.map((game) => (
            <article
              key={game.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-colors hover:border-slate-300"
            >
              <GameThumbnail
                src={game.thumbnail}
                alt={game.title}
                className="w-full aspect-[4/3] border-b border-slate-100"
              />

              <div className="p-5 flex-1 flex flex-col gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="capitalize">{game.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{game.orientation}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">v{game.version}</span>
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 leading-snug">
                    {game.title}
                  </h2>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                  {game.description || 'Belum ada deskripsi.'}
                </p>

                <p className="text-xs font-mono text-slate-500 truncate">{game.url}</p>

                <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleEnabled(game)}
                    className={`text-xs font-medium cursor-pointer transition-colors ${
                      game.enabled
                        ? 'text-emerald-700 hover:text-emerald-800'
                        : 'text-amber-700 hover:text-amber-800'
                    }`}
                  >
                    {game.enabled ? 'Aktif' : 'Nonaktif'}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onLaunchSimulator(game)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Uji
                    </button>
                    <a
                      href={game.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Buka URL game"
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onEditGame(game)}
                      aria-label={`Edit ${game.title}`}
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGame(game)}
                      aria-label={`Hapus ${game.title}`}
                      className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Game</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Orientasi</th>
                <th className="py-3 px-4">Versi</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredGames.map((game) => (
                <tr key={game.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <GameThumbnail
                        src={game.thumbnail}
                        alt={game.title}
                        className="w-12 h-9 rounded-md border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">{game.title}</p>
                        <p className="text-xs font-mono text-slate-500 truncate max-w-xs">
                          {game.id}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 capitalize text-slate-700">{game.category}</td>
                  <td className="py-3 px-4 capitalize text-slate-700">{game.orientation}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                    v{game.version}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onToggleEnabled(game)}
                      className={`text-xs font-medium cursor-pointer ${
                        game.enabled ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {game.enabled ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onLaunchSimulator(game)}
                        className="px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                      >
                        Uji
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditGame(game)}
                        aria-label={`Edit ${game.title}`}
                        className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteGame(game)}
                        aria-label={`Hapus ${game.title}`}
                        className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
