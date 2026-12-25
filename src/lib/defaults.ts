import type { CatalogRecord, ExportedCatalogJson, GameRecord } from '../types/catalog';

export const PRESET_THUMBNAILS = [
  {
    label: 'Bubble Shooter',
    url: '/src/assets/images/game_bubble_shooter_1798179361154.jpg',
  },
  {
    label: 'Jelly Boom',
    url: '/src/assets/images/game_jelly_boom_1798179359748.jpg',
  },
  {
    label: 'Chess Kingdom',
    url: '/src/assets/images/game_chess_kingdom_1798212693730.jpg',
  },
] as const;

export const DEFAULT_CATALOG_ID = 'gabut-main';

export function createDefaultCatalog(ownerId = 'local'): CatalogRecord {
  return {
    id: DEFAULT_CATALOG_ID,
    ownerId,
    name: 'Gabut Games Catalog',
    schemaVersion: 1,
    baseUrl: 'https://game.gabutgame.my.id',
    sdkUrl: 'https://game.gabutgame.my.id/sdk/gabut-sdk.js',
    minAppVersion: 1,
    allowedDomains: [
      'gabut-bubble-shoter.khususmyasn.workers.dev',
      'game.gabutgame.my.id',
      'chess-kingdom.eccko-w9.workers.dev',
    ],
    isPublic: true,
    createdAt: '2026-12-24T00:00:00.000Z',
    updatedAt: '2026-12-24T00:00:00.000Z',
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
      id: 'jelly-boom',
      ownerId,
      catalogId,
      title: 'Jelly Boom',
      description: 'Susun dan ledakkan jeli warna cerah untuk meraih skor tertinggi.',
      url: 'https://game.gabutgame.my.id/game/mini/jellyboom.html',
      thumbnail: PRESET_THUMBNAILS[1].url,
      category: 'puzzle',
      orientation: 'portrait',
      version: '1.0.0',
      minAppVersion: 1,
      enabled: true,
      featured: true,
      sortOrder: 1,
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
      thumbnail: PRESET_THUMBNAILS[2].url,
      category: 'board',
      orientation: 'portrait',
      version: '1.0.0',
      minAppVersion: 1,
      enabled: true,
      featured: true,
      sortOrder: 2,
      createdAt: '2026-12-25T00:00:00.000Z',
      updatedAt: '2026-12-25T00:00:00.000Z',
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
      thumbnail: g.thumbnail,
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
