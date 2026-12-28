import type { CatalogRecord, ExportedCatalogJson, GameRecord } from '../types/catalog';

export const PUBLIC_CATALOG_BASE_URL = 'https://catalogjson.eccko-w9.workers.dev';

export const PRESET_THUMBNAILS = [
  {
    id: 'bubble-shooter',
    label: 'Bubble Shooter',
    url: '/src/assets/images/game_bubble_shooter_1798179361154.jpg',
  },
  {
    id: 'chess-kingdom',
    label: 'Chess Kingdom',
    url: '/src/assets/images/game_chess_kingdom_1798212693730.jpg',
  },
  {
    id: 'blockblast-pingguin',
    label: 'Block Blast Pingguin',
    url: '/src/assets/images/game_blockblast_pingguin_1798214036091.jpg',
  },
  {
    id: 'bike-race',
    label: 'Bike Race',
    url: '/src/assets/images/game_bike_race_1798265919901.jpg',
  },
  {
    id: 'tetris-3d',
    label: 'Tetris 3D',
    url: '/src/assets/images/game_tetris_3d_clean_1798288002647.jpg',
  },
  {
    id: 'ular-tangga-ceria',
    label: 'Ular Tangga',
    url: '/src/assets/images/game_ular_tangga_ceria_final_1798322589886.jpg',
  },
  {
    id: 'dapur-rapi',
    label: 'Dapur Rapi',
    url: '/src/assets/images/game_dapur_rapi_1798436461629.jpg',
  },
] as const;

export const DEFAULT_CATALOG_ID = 'gabut-main';

export function resolvePublicThumbnailUrl(
  thumbnail: string,
  gameId: string,
  baseUrl?: string,
): string {
  const trimmed = thumbnail.trim();
  if (trimmed.startsWith('https://')) return trimmed;
  const cleanBase = (baseUrl?.trim() || PUBLIC_CATALOG_BASE_URL).replace(/\/+$/, '');
  return `${cleanBase}/thumbs/${gameId}.jpg`;
}

export function createDefaultCatalog(ownerId = 'local'): CatalogRecord {
  return {
    id: DEFAULT_CATALOG_ID,
    ownerId,
    name: 'Gabut Games Catalog',
    schemaVersion: 1,
    baseUrl: PUBLIC_CATALOG_BASE_URL,
    sdkUrl: 'https://game.gabutgame.my.id/sdk/gabut-sdk.js',
    minAppVersion: 1,
    allowedDomains: [
      'gabut-bubble-shoter.khususmyasn.workers.dev',
      'chess-kingdom.eccko-w9.workers.dev',
      'blockblast-pingguin.eccko-w9.workers.dev',
      'bike-race.eccko-w9.workers.dev',
      'tetris-3d.eccko-w9.workers.dev',
      'ular-tangga-ceria.eccko-w9.workers.dev',
      'dapur-rapi.eccko-w9.workers.dev',
    ],
    isPublic: true,
    createdAt: '2026-12-24T00:00:00.000Z',
    updatedAt: '2026-12-27T00:00:00.000Z',
  };
}

export function createDefaultGames(
  catalogId = DEFAULT_CATALOG_ID,
  ownerId = 'local',
): GameRecord[] {
  return [
    {
      id: 'bubble-shooter',
      ownerId,
      catalogId,
      title: 'Gabut Bubble Shooter',
      description: 'Tembak dan pecahkan gelembung warna-warni dengan bidikan presisi.',
      url: 'https://gabut-bubble-shoter.khususmyasn.workers.dev/',
      thumbnail: PRESET_THUMBNAILS[0].url,
      category: 'arcade',
      orientation: 'portrait',
      version: '1.0.0',
      minAppVersion: 1,
      enabled: true,
      featured: true,
      sortOrder: 0,
      createdAt: '2026-12-24T00:00:00.000Z',
      updatedAt: '2026-12-24T00:00:00.000Z',
    },
    {
      id: 'chess-kingdom',
      ownerId,
      catalogId,
      title: 'Chess Kingdom',
      description: 'Asah strategi catur klasik melawan lawan di kerajaan papan bidak.',
      url: 'https://chess-kingdom.eccko-w9.workers.dev/',
      thumbnail: PRESET_THUMBNAILS[1].url,
      category: 'board',
      orientation: 'portrait',
      version: '1.0.0',
      minAppVersion: 1,
      enabled: true,
      featured: true,
      sortOrder: 1,
      createdAt: '2026-12-25T00:00:00.000Z',
      updatedAt: '2026-12-25T00:00:00.000Z',
    },
    {
      id: 'blockblast-pingguin',
      ownerId,
      catalogId,
      title: 'Block Blast Pingguin',
      description: 'Susun balok es bersama pingguin lucu dan bersihkan baris sebanyak mungkin.',
      url: 'https://blockblast-pingguin.eccko-w9.workers.dev/',
      thumbnail: PRESET_THUMBNAILS[2].url,
      category: 'puzzle',
      orientation: 'portrait',
      version: '1.0.0',
      minAppVersion: 1,
      enabled: true,
      featured: true,
      sortOrder: 2,
      createdAt: '2026-12-25T00:00:00.000Z',
      updatedAt: '2026-12-25T00:00:00.000Z',
    },
    {
      id: 'bike-race',
      ownerId,
      catalogId,
      title: 'Bike Race',
      description: 'Balap sepeda 3D low-poly melintasi lintasan pegunungan, atur stamina dan sprint menuju garis finish.',
      url: 'https://bike-race.eccko-w9.workers.dev/',
      thumbnail: PRESET_THUMBNAILS[3].url,
      category: 'sports',
      orientation: 'portrait',
      version: '1.0.0',
      minAppVersion: 1,
      enabled: true,
      featured: true,
      sortOrder: 3,
      createdAt: '2026-12-26T00:00:00.000Z',
      updatedAt: '2026-12-26T00:00:00.000Z',
    },
    {
      id: 'tetris-3d',
      ownerId,
      catalogId,
      title: 'Tetris 3D',
      description: 'Susun balok 3D pastel di papan kayu estetik, bersihkan baris dan kejar skor tertinggi.',
      url: 'https://tetris-3d.eccko-w9.workers.dev/',
      thumbnail: PRESET_THUMBNAILS[4].url,
      category: 'puzzle',
      orientation: 'portrait',
      version: '1.0.0',
      minAppVersion: 1,
      enabled: true,
      featured: true,
      sortOrder: 4,
      createdAt: '2026-12-26T00:00:00.000Z',
      updatedAt: '2026-12-26T00:00:00.000Z',
    },
    {
      id: 'ular-tangga-ceria',
      ownerId,
      catalogId,
      title: 'Ular Tangga',
      description: 'Lempar dadu, naiki tangga, hindari ular warna-warni, dan jadilah yang pertama mencapai petak 100.',
      url: 'https://ular-tangga-ceria.eccko-w9.workers.dev/',
      thumbnail: PRESET_THUMBNAILS[5].url,
      category: 'board',
      orientation: 'portrait',
      version: '1.0.0',
      minAppVersion: 1,
      enabled: true,
      featured: true,
      sortOrder: 5,
      createdAt: '2026-12-26T00:00:00.000Z',
      updatedAt: '2026-12-26T00:00:00.000Z',
    },
    {
      id: 'dapur-rapi',
      ownerId,
      catalogId,
      title: 'Dapur Rapi',
      description: 'Rapikan dan tata peralatan dapur dengan tepat agar dapur kembali bersih dan tertata.',
      url: 'https://dapur-rapi.eccko-w9.workers.dev/',
      thumbnail: PRESET_THUMBNAILS[6].url,
      category: 'puzzle',
      orientation: 'portrait',
      version: '1.0.0',
      minAppVersion: 1,
      enabled: true,
      featured: true,
      sortOrder: 6,
      createdAt: '2026-12-27T00:00:00.000Z',
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
  ];
}

export function buildExportCatalogJson(
  catalog: CatalogRecord,
  games: GameRecord[],
): ExportedCatalogJson {
  const sorted = [...games].sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
  return {
    schemaVersion: catalog.schemaVersion,
    updatedAt: new Date().toISOString().slice(0, 10),
    name: catalog.name,
    baseUrl: catalog.baseUrl,
    sdkUrl: catalog.sdkUrl,
    minAppVersion: catalog.minAppVersion,
    allowedDomains: catalog.allowedDomains,
    games: sorted.map((g) => ({
      id: g.id,
      title: g.title,
      description: g.description,
      url: g.url,
      thumbnail: resolvePublicThumbnailUrl(g.thumbnail, g.id, catalog.baseUrl),
      category: g.category,
      orientation: g.orientation,
      version: g.version,
      minAppVersion: g.minAppVersion,
      enabled: g.enabled,
      featured: g.featured,
      sortOrder: g.sortOrder,
    })),
  };
}
