import { Image as ImageIcon, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { PRESET_THUMBNAILS } from '../lib/defaults';
import {
  GAME_CATEGORIES,
  GAME_ORIENTATIONS,
  slugifyGameId,
  validateGameDraft,
} from '../lib/validation';
import type { GameCategory, GameOrientation, GameRecord } from '../types/catalog';
import { GameThumbnail } from './GameThumbnail';

interface GameEditorModalProps {
  open: boolean;
  editingGame: GameRecord | null;
  catalogId: string;
  ownerId: string;
  nextSortOrder: number;
  existingIds: string[];
  onClose: () => void;
  onSave: (game: GameRecord, isExisting: boolean) => Promise<void>;
  onOpenThumbnailGenerator?: (draft: {
    id: string;
    title: string;
    category: GameCategory;
  }) => void;
}

export function GameEditorModal({
  open,
  editingGame,
  catalogId,
  ownerId,
  nextSortOrder,
  existingIds,
  onClose,
  onSave,
  onOpenThumbnailGenerator,
}: GameEditorModalProps) {
  const isEditing = Boolean(editingGame);
  const [id, setId] = useState('');
  const [idTouched, setIdTouched] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [category, setCategory] = useState<GameCategory>('arcade');
  const [orientation, setOrientation] = useState<GameOrientation>('portrait');
  const [version, setVersion] = useState('1.0.0');
  const [minAppVersion, setMinAppVersion] = useState(1);
  const [sortOrder, setSortOrder] = useState(0);
  const [enabled, setEnabled] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingGame) {
      setId(editingGame.id);
      setIdTouched(true);
      setTitle(editingGame.title);
      setDescription(editingGame.description);
      setUrl(editingGame.url);
      setThumbnail(editingGame.thumbnail);
      setCategory(editingGame.category);
      setOrientation(editingGame.orientation);
      setVersion(editingGame.version);
      setMinAppVersion(editingGame.minAppVersion);
      setSortOrder(editingGame.sortOrder);
      setEnabled(editingGame.enabled);
      setFeatured(editingGame.featured);
    } else {
      setId('');
      setIdTouched(false);
      setTitle('');
      setDescription('');
      setUrl('https://');
      setThumbnail(PRESET_THUMBNAILS[0].url);
      setCategory('arcade');
      setOrientation('portrait');
      setVersion('1.0.0');
      setMinAppVersion(1);
      setSortOrder(nextSortOrder);
      setEnabled(true);
      setFeatured(false);
    }
  }, [open, editingGame, nextSortOrder]);

  if (!open) return null;

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEditing && !idTouched) {
      setId(slugifyGameId(val));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanId = id.trim().toLowerCase();
    const validationError = validateGameDraft({
      id: cleanId,
      title,
      description,
      url,
      thumbnail,
      version,
      minAppVersion: Number(minAppVersion),
      sortOrder: Number(sortOrder),
    });
    if (validationError) {
      setError(validationError);
      return;
    }
    if (!isEditing && existingIds.includes(cleanId)) {
      setError(`ID "${cleanId}" sudah dipakai game lain di katalog ini.`);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave(
        {
          id: cleanId,
          ownerId: editingGame?.ownerId || ownerId,
          catalogId: editingGame?.catalogId || catalogId,
          title: title.trim(),
          description: description.trim(),
          url: url.trim(),
          thumbnail: thumbnail.trim(),
          category,
          orientation,
          version: version.trim(),
          minAppVersion: Number(minAppVersion),
          sortOrder: Number(sortOrder),
          enabled,
          featured,
          createdAt: editingGame?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        isEditing,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan game.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-editor-title"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-sm my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="game-editor-title" className="text-base font-semibold text-slate-900">
            {isEditing ? 'Edit Game' : 'Tambah Game Baru'}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Judul Game</span>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                maxLength={80}
                placeholder="Contoh: Dino Runner"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                required
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">ID Game (slug)</span>
              <input
                type="text"
                value={id}
                onChange={(e) => {
                  setIdTouched(true);
                  setId(e.target.value.toLowerCase());
                }}
                disabled={isEditing}
                maxLength={64}
                placeholder="dino-runner"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                required
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">URL Launch Game (HTTPS)</span>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              maxLength={500}
              placeholder="https://game.gabutgame.my.id/game/mini/nama-game.html"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              required
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Deskripsi Singkat</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={280}
              rows={2}
              placeholder="Ringkasan singkat yang tampil di kartu aplikasi Android."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-4 items-start">
            <div className="space-y-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">URL Thumbnail</span>
                <input
                  type="text"
                  value={thumbnail}
                  onChange={(e) => setThumbnail(e.target.value)}
                  maxLength={500}
                  placeholder="https://... atau /src/assets/images/..."
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">Pilih cover:</span>
                {PRESET_THUMBNAILS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setThumbnail(preset.url)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      thumbnail === preset.url
                        ? 'border-blue-600 text-blue-700 bg-blue-50'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                {onOpenThumbnailGenerator && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenThumbnailGenerator({
                        id: id || slugifyGameId(title) || 'game-cover',
                        title: title || 'Game Baru',
                        category,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 text-slate-700 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <ImageIcon className="w-3 h-3" />
                    Buat Cover
                  </button>
                )}
              </div>
            </div>
            <GameThumbnail
              src={thumbnail}
              alt={title || 'Preview thumbnail'}
              className="w-full aspect-[4/3] rounded-lg border border-slate-200"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Kategori</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GameCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {GAME_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Orientasi</span>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as GameOrientation)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {GAME_ORIENTATIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Versi Game</span>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                maxLength={24}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Min. App Ver.</span>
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

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-6">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                Aktif di Android
              </label>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                Unggulan
              </label>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <span>Urutan:</span>
              <input
                type="number"
                min={0}
                max={10000}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                className="w-20 px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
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
              {saving ? 'Menyimpan...' : isEditing ? 'Simpan Perubahan' : 'Tambahkan Game'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
