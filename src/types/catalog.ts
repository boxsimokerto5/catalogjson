export type GameCategory = 'arcade' | 'puzzle' | 'casual' | 'action' | 'board' | 'sports';

export type GameOrientation = 'portrait' | 'landscape' | 'any';

export interface CatalogRecord {
  id: string;
  ownerId: string;
  name: string;
  schemaVersion: number;
  baseUrl: string;
  sdkUrl: string;
  minAppVersion: number;
  allowedDomains: string[];
  isPublic: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface GameRecord {
  id: string;
  ownerId: string;
  catalogId: string;
  title: string;
  description: string;
  url: string;
  thumbnail: string;
  category: GameCategory;
  orientation: GameOrientation;
  version: string;
  minAppVersion: number;
  enabled: boolean;
  featured: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExportedCatalogJson {
  schemaVersion: number;
  updatedAt: string;
  name: string;
  baseUrl: string;
  sdkUrl: string;
  minAppVersion: number;
  allowedDomains: string[];
  games: Array<{
    id: string;
    title: string;
    description: string;
    url: string;
    thumbnail: string;
    category: GameCategory;
    orientation: GameOrientation;
    version: string;
    minAppVersion: number;
    enabled: boolean;
    featured: boolean;
    sortOrder: number;
  }>;
}

export type ActiveTab = 'catalog' | 'simulator' | 'sdk' | 'android';

export interface BridgeLogEntry {
  id: string;
  timestamp: string;
  direction: 'game->android' | 'android->game' | 'system';
  method: string;
  payload: string;
}

export interface AndroidGenConfig {
  packageName: string;
  bridgeName: string;
  catalogUrl: string;
}
