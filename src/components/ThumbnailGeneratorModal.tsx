import { Download, Image as ImageIcon, RefreshCw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PRESET_THUMBNAILS } from '../lib/defaults';
import { GAME_CATEGORIES, slugifyGameId } from '../lib/validation';
import type { GameCategory, GameRecord } from '../types/catalog';

interface ThumbnailGeneratorModalProps {
  open: boolean;
  initialGame?: {
    id: string;
    title: string;
    category: GameCategory;
    thumbnail?: string;
  } | null;
  games: GameRecord[];
  onClose: () => void;
  onApplyPresetUrl?: (url: string) => void;
}

type ThemeId = 'navy' | 'plum' | 'teal' | 'amber' | 'slate';
type MotifId = 'bubbles' | 'jelly' | 'stars' | 'grid' | 'gamepad';
type AspectId = '4:3' | '16:9';

interface ThemeOption {
  id: ThemeId;
  label: string;
  bgStart: string;
  bgEnd: string;
  accentA: string;
  accentB: string;
  accentC: string;
  textColor: string;
  mutedColor: string;
}

const THEMES: ReadonlyArray<ThemeOption> = [
  {
    id: 'navy',
    label: 'Twilight Navy',
    bgStart: '#0F172A',
    bgEnd: '#1E3A5F',
    accentA: '#FF6B5B',
    accentB: '#FBBF24',
    accentC: '#2DD4BF',
    textColor: '#FFFFFF',
    mutedColor: 'rgba(255,255,255,0.72)',
  },
  {
    id: 'plum',
    label: 'Botanical Plum',
    bgStart: '#312E81',
    bgEnd: '#581C87',
    accentA: '#F472B6',
    accentB: '#FDE047',
    accentC: '#34D399',
    textColor: '#FFFFFF',
    mutedColor: 'rgba(255,255,255,0.75)',
  },
  {
    id: 'teal',
    label: 'Ocean Mint',
    bgStart: '#0F2933',
    bgEnd: '#0F766E',
    accentA: '#5EEAD4',
    accentB: '#FDBA74',
    accentC: '#F9FAFB',
    textColor: '#FFFFFF',
    mutedColor: 'rgba(255,255,255,0.75)',
  },
  {
    id: 'amber',
    label: 'Warm Sunset',
    bgStart: '#451A03',
    bgEnd: '#B45309',
    accentA: '#FDE047',
    accentB: '#FB7185',
    accentC: '#FFFFFF',
    textColor: '#FFFFFF',
    mutedColor: 'rgba(255,255,255,0.78)',
  },
  {
    id: 'slate',
    label: 'Clean Slate',
    bgStart: '#1E293B',
    bgEnd: '#334155',
    accentA: '#60A5FA',
    accentB: '#A78BFA',
    accentC: '#34D399',
    textColor: '#FFFFFF',
    mutedColor: 'rgba(255,255,255,0.72)',
  },
];

const MOTIFS: ReadonlyArray<{ id: MotifId; label: string }> = [
  { id: 'bubbles', label: 'Bubble Cluster' },
  { id: 'jelly', label: 'Jelly Grid' },
  { id: 'stars', label: 'Star Burst' },
  { id: 'grid', label: 'Arcade Tiles' },
  { id: 'gamepad', label: 'Minimal Icon' },
];

function drawMotif(
  ctx: CanvasRenderingContext2D,
  motif: MotifId,
  width: number,
  height: number,
  theme: ThemeOption,
) {
  ctx.save();

  if (motif === 'bubbles') {
    const spots = [
      { x: 0.78, y: 0.28, r: 0.14, c: theme.accentA },
      { x: 0.90, y: 0.45, r: 0.10, c: theme.accentB },
      { x: 0.67, y: 0.46, r: 0.085, c: theme.accentC },
      { x: 0.80, y: 0.62, r: 0.095, c: theme.accentA },
      { x: 0.63, y: 0.22, r: 0.06, c: theme.accentB },
      { x: 0.93, y: 0.20, r: 0.055, c: theme.accentC },
    ];
    for (const s of spots) {
      const cx = s.x * width;
      const cy = s.y * height;
      const r = s.r * Math.min(width, height);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = s.c;
      ctx.fill();
      // Subtle highlight crescent
      ctx.beginPath();
      ctx.arc(cx - r * 0.28, cy - r * 0.28, r * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.fill();
    }
  } else if (motif === 'jelly') {
    const cols = 4;
    const rows = 4;
    const size = Math.min(width, height) * 0.135;
    const gap = size * 0.18;
    const startX = width * 0.56;
    const startY = (height - (rows * size + (rows - 1) * gap)) / 2;
    const palette = [theme.accentA, theme.accentB, theme.accentC, '#F8FAFC'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * (size + gap);
        const y = startY + r * (size + gap);
        const color = palette[(r * 3 + c) % palette.length];
        ctx.fillStyle = color;
        ctx.globalAlpha = (r + c) % 5 === 0 ? 0.45 : 0.92;
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, size * 0.24);
        ctx.fill();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(x + size * 0.16, y + size * 0.14, size * 0.68, size * 0.22, size * 0.1);
        ctx.fill();
      }
    }
  } else if (motif === 'stars') {
    const cx = width * 0.78;
    const cy = height * 0.48;
    const rays = 12;
    ctx.translate(cx, cy);
    for (let i = 0; i < rays; i++) {
      ctx.rotate((Math.PI * 2) / rays);
      ctx.fillStyle = i % 2 === 0 ? theme.accentA : theme.accentB;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-width * 0.03, -Math.max(width, height) * 0.45);
      ctx.lineTo(width * 0.03, -Math.max(width, height) * 0.45);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    const outer = Math.min(width, height) * 0.22;
    const inner = outer * 0.45;
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? outer : inner;
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = theme.accentB;
    ctx.fill();
  } else if (motif === 'grid') {
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    const step = Math.min(width, height) * 0.12;
    for (let x = width * 0.52; x < width + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height + step; y += step) {
      ctx.beginPath();
      ctx.moveTo(width * 0.52, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.92;
    const blocks = [
      { x: 0.62, y: 0.24, c: theme.accentA },
      { x: 0.74, y: 0.36, c: theme.accentB },
      { x: 0.86, y: 0.24, c: theme.accentC },
      { x: 0.74, y: 0.60, c: theme.accentA },
      { x: 0.86, y: 0.48, c: theme.accentB },
    ];
    for (const b of blocks) {
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.roundRect(b.x * width, b.y * height, step * 0.72, step * 0.72, 12);
      ctx.fill();
    }
  } else {
    // minimal gamepad mark
    const cx = width * 0.78;
    const cy = height * 0.5;
    const rw = Math.min(width, height) * 0.42;
    const rh = rw * 0.62;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.roundRect(cx - rw / 2, cy - rh / 2, rw, rh, rh * 0.42);
    ctx.fill();
    ctx.fillStyle = theme.accentB;
    ctx.beginPath();
    ctx.arc(cx + rw * 0.22, cy - rh * 0.08, rh * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.accentA;
    ctx.beginPath();
    ctx.arc(cx + rw * 0.31, cy + rh * 0.08, rh * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - rw * 0.28, cy - rh * 0.04, rw * 0.16, rh * 0.09);
    ctx.fillRect(cx - rw * 0.225, cy - rh * 0.14, rw * 0.055, rh * 0.29);
  }

  ctx.restore();
}

function wrapTitleLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['Game Baru'];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === 2) break;
    }
  }
  lines.push(current);
  return lines.slice(0, 3);
}

export function ThumbnailGeneratorModal({
  open,
  initialGame,
  games,
  onClose,
  onApplyPresetUrl,
}: ThumbnailGeneratorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [title, setTitle] = useState('Gabut Bubble Shooter');
  const [fileSlug, setFileSlug] = useState('bubble-shooter');
  const [subtitle, setSubtitle] = useState('ARCADE');
  const [themeId, setThemeId] = useState<ThemeId>('navy');
  const [motifId, setMotifId] = useState<MotifId>('bubbles');
  const [aspect, setAspect] = useState<AspectId>('4:3');

  useEffect(() => {
    if (!open) return;
    const source = initialGame || games[0];
    if (source) {
      setTitle(source.title);
      setFileSlug(source.id || slugifyGameId(source.title));
      setSubtitle(source.category.toUpperCase());
      setMotifId(source.category === 'puzzle' ? 'jelly' : 'bubbles');
      setThemeId(source.category === 'puzzle' ? 'plum' : 'navy');
    }
  }, [open, initialGame, games]);

  const width = aspect === '16:9' ? 1280 : 800;
  const height = aspect === '16:9' ? 720 : 600;
  const activeTheme = THEMES.find((t) => t.id === themeId) || THEMES[0];

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = width;
    canvas.height = height;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, activeTheme.bgStart);
    grad.addColorStop(1, activeTheme.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle soft radial glow behind motif
    const radial = ctx.createRadialGradient(
      width * 0.78,
      height * 0.45,
      height * 0.05,
      width * 0.78,
      height * 0.45,
      width * 0.48,
    );
    radial.addColorStop(0, 'rgba(255,255,255,0.14)');
    radial.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, width, height);

    // Geometric motif on right half
    drawMotif(ctx, motifId, width, height, activeTheme);

    // Readability scrim on left side for typography
    const scrim = ctx.createLinearGradient(0, 0, width * 0.68, 0);
    scrim.addColorStop(0, 'rgba(2, 6, 23, 0.56)');
    scrim.addColorStop(0.75, 'rgba(2, 6, 23, 0.25)');
    scrim.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);

    // Left padding
    const padX = Math.round(width * 0.075);
    const maxTextWidth = width * 0.52;

    // Category label
    ctx.fillStyle = activeTheme.accentB;
    ctx.font = `700 ${Math.round(height * 0.042)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(subtitle.trim().toUpperCase() || 'GAME', padX, height * 0.26);

    // Display title
    const titleSize = Math.round(height * (aspect === '16:9' ? 0.115 : 0.105));
    ctx.fillStyle = activeTheme.textColor;
    ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const lines = wrapTitleLines(ctx, title, maxTextWidth);
    const lineHeight = titleSize * 1.12;
    let y = height * 0.35;
    for (const line of lines) {
      ctx.fillText(line, padX, y);
      y += lineHeight;
    }

    // Bottom brand footer
    ctx.fillStyle = activeTheme.mutedColor;
    ctx.font = `500 ${Math.round(height * 0.036)}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'bottom';
    ctx.fillText('gabutgame.my.id', padX, height * 0.89);

    // Subtle hairline border frame
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, width - 4, height - 4);
  }, [open, width, height, activeTheme, motifId, title, subtitle, aspect]);

  if (!open) return null;

  const handleDownloadGenerated = (format: 'png' | 'jpg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cleanSlug = slugifyGameId(fileSlug || title) || 'game-cover';
    const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
    const dataUrl = canvas.toDataURL(mime, format === 'jpg' ? 0.92 : undefined);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${cleanSlug}.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownloadPreset = (url: string, gameId: string) => {
    const filename = `${slugifyGameId(gameId) || 'cover'}.jpg`;
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownloadAllPresets = () => {
    PRESET_THUMBNAILS.forEach((preset, idx) => {
      setTimeout(() => {
        handleDownloadPreset(preset.url, preset.id);
      }, idx * 250);
    });
  };

  const handlePickExistingGame = (gameId: string) => {
    const g = games.find((item) => item.id === gameId);
    if (!g) return;
    setTitle(g.title);
    setFileSlug(g.id);
    setSubtitle(g.category.toUpperCase());
    setMotifId(g.category === 'puzzle' ? 'jelly' : 'bubbles');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="thumb-gen-title"
    >
      <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-xl shadow-sm my-8 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="thumb-gen-title" className="text-base font-semibold text-slate-900">
              Generator Thumbnail Game
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Buat cover PNG/JPG siap upload ke GitHub, Cloudflare Pages, atau R2.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6">
          {/* Live canvas preview */}
          <div className="space-y-4">
            <div className="bg-slate-100 border border-slate-200 rounded-xl p-3 flex items-center justify-center">
              <canvas
                ref={canvasRef}
                className="w-full h-auto rounded-lg shadow-sm block"
                style={{ aspectRatio: aspect === '16:9' ? '16 / 9' : '4 / 3' }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {width} × {height} px · {slugifyGameId(fileSlug || title) || 'game-cover'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadGenerated('png')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh PNG
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadGenerated('jpg')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh JPG
                </button>
              </div>
            </div>

            {/* Downloadable preset AI-illustrated covers already bundled */}
            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-700">
                  Cover Ilustrasi Siap Unduh ({PRESET_THUMBNAILS.length} game)
                </p>
                <button
                  type="button"
                  onClick={handleDownloadAllPresets}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Unduh Semua
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {PRESET_THUMBNAILS.map((preset) => (
                  <div
                    key={preset.url}
                    className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50"
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="w-full aspect-[4/3] object-cover"
                    />
                    <div className="p-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block text-xs font-medium text-slate-800 truncate">
                          {preset.label}
                        </span>
                        <span className="block text-[10px] font-mono text-slate-500 truncate">
                          {preset.id}.jpg
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {onApplyPresetUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              onApplyPresetUrl(preset.url);
                              onClose();
                            }}
                            className="px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-50 rounded cursor-pointer"
                          >
                            Pakai
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDownloadPreset(preset.url, preset.id)}
                          aria-label={`Unduh ${preset.id}.jpg`}
                          className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-4">
            {games.length > 0 && (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">Isi dari Game di Katalog</span>
                <select
                  onChange={(e) => handlePickExistingGame(e.target.value)}
                  defaultValue={initialGame?.id || games[0].id}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title} ({g.id})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Judul di Cover</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={48}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">Label Kategori</span>
                <select
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  {GAME_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.label.toUpperCase()}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">Nama File</span>
                <input
                  type="text"
                  value={fileSlug}
                  onChange={(e) => setFileSlug(e.target.value.toLowerCase())}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Rasio Gambar</span>
              <div className="grid grid-cols-2 gap-2">
                {(['4:3', '16:9'] as AspectId[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAspect(opt)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      aspect === opt
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {opt === '4:3' ? '4:3 (Kartu Game)' : '16:9 (Unggulan)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Tema Warna</span>
              <div className="flex flex-wrap gap-2">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setThemeId(t.id)}
                    className={`inline-flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      themeId === t.id
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${t.bgStart}, ${t.accentA})`,
                      }}
                    />
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Motif Ilustrasi</span>
              <div className="grid grid-cols-2 gap-2">
                {MOTIFS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMotifId(m.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer text-left ${
                      motifId === m.id
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextTheme = THEMES[(THEMES.findIndex((t) => t.id === themeId) + 1) % THEMES.length];
                const nextMotif = MOTIFS[(MOTIFS.findIndex((m) => m.id === motifId) + 1) % MOTIFS.length];
                setThemeId(nextTheme.id);
                setMotifId(nextMotif.id);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Acak Gaya
            </button>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1 text-xs text-slate-600 leading-relaxed">
              <p className="font-medium text-slate-900 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5" />
                Cara pasang di Android
              </p>
              <p>
                Unduh file <span className="font-mono">{slugifyGameId(fileSlug || title) || 'game'}.jpg</span> di atas lalu taruh di folder <span className="font-mono">public/thumbs/</span> pada repo GitHub <strong>catalogjson</strong>. Saat di-export, <span className="font-mono">catalog.json</span> otomatis mengarah ke <span className="font-mono">https://catalogjson.eccko-w9.workers.dev/thumbs/{slugifyGameId(fileSlug || title) || 'game'}.jpg</span>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
