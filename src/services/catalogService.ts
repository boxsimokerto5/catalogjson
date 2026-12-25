import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { createDefaultCatalog, createDefaultGames } from '../lib/defaults';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { sanitizeDomainList } from '../lib/validation';
import type { CatalogRecord, GameRecord } from '../types/catalog';

function timestampToIso(val: unknown): string {
  if (val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function loadUserCatalogs(uid: string): Promise<CatalogRecord[]> {
  const path = 'catalogs';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(10),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || uid),
        name: String(data.name || 'Gabut Catalog'),
        schemaVersion: Number(data.schemaVersion || 1),
        baseUrl: String(data.baseUrl || ''),
        sdkUrl: String(data.sdkUrl || ''),
        minAppVersion: Number(data.minAppVersion || 1),
        allowedDomains: Array.isArray(data.allowedDomains)
          ? data.allowedDomains.map(String)
          : [],
        isPublic: Boolean(data.isPublic),
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadCatalogGames(catalogId: string): Promise<GameRecord[]> {
  const path = `catalogs/${catalogId}/games`;
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    const items: GameRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        ownerId: String(data.ownerId || ''),
        catalogId: String(data.catalogId || catalogId),
        title: String(data.title || ''),
        description: String(data.description || ''),
        url: String(data.url || ''),
        thumbnail: String(data.thumbnail || ''),
        category: data.category || 'casual',
        orientation: data.orientation || 'portrait',
        version: String(data.version || '1.0.0'),
        minAppVersion: Number(data.minAppVersion || 1),
        enabled: Boolean(data.enabled),
        featured: Boolean(data.featured),
        sortOrder: Number(data.sortOrder || 0),
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      };
    });
    return items.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedInitialCloudCatalog(
  uid: string,
  catalogId: string,
): Promise<{ catalog: CatalogRecord; games: GameRecord[] }> {
  const catBase = createDefaultCatalog(uid);
  const catalogRef = doc(db, 'catalogs', catalogId);
  const catPayload = {
    ownerId: uid,
    name: catBase.name,
    schemaVersion: catBase.schemaVersion,
    baseUrl: catBase.baseUrl,
    sdkUrl: catBase.sdkUrl,
    minAppVersion: catBase.minAppVersion,
    allowedDomains: sanitizeDomainList(catBase.allowedDomains),
    isPublic: catBase.isPublic,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(catalogRef, catPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `catalogs/${catalogId}`);
  }

  const starterGames = createDefaultGames(catalogId, uid);
  const batch = writeBatch(db);
  for (const g of starterGames) {
    const gameRef = doc(db, 'catalogs', catalogId, 'games', g.id);
    batch.set(gameRef, {
      id: g.id,
      ownerId: uid,
      catalogId,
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `catalogs/${catalogId}/games`);
  }

  return {
    catalog: { ...catBase, id: catalogId, ownerId: uid },
    games: starterGames,
  };
}

export async function updateCatalogCloud(
  catalogId: string,
  patch: {
    name: string;
    schemaVersion: number;
    baseUrl: string;
    sdkUrl: string;
    minAppVersion: number;
    allowedDomains: string[];
    isPublic: boolean;
  },
): Promise<void> {
  const path = `catalogs/${catalogId}`;
  try {
    await updateDoc(doc(db, 'catalogs', catalogId), {
      name: patch.name.trim().slice(0, 80),
      schemaVersion: Math.max(1, Math.min(100, Math.floor(patch.schemaVersion))),
      baseUrl: patch.baseUrl.trim().slice(0, 300),
      sdkUrl: patch.sdkUrl.trim().slice(0, 300),
      minAppVersion: Math.max(1, Math.min(100000, Math.floor(patch.minAppVersion))),
      allowedDomains: sanitizeDomainList(patch.allowedDomains),
      isPublic: Boolean(patch.isPublic),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveGameCloud(
  uid: string,
  catalogId: string,
  game: GameRecord,
  isExisting: boolean,
): Promise<void> {
  const path = `catalogs/${catalogId}/games/${game.id}`;
  const ref = doc(db, 'catalogs', catalogId, 'games', game.id);
  try {
    if (isExisting) {
      await updateDoc(ref, {
        title: game.title.trim().slice(0, 80),
        description: game.description.trim().slice(0, 280),
        url: game.url.trim().slice(0, 500),
        thumbnail: game.thumbnail.trim().slice(0, 500),
        category: game.category,
        orientation: game.orientation,
        version: game.version.trim().slice(0, 24),
        minAppVersion: Math.max(1, Math.min(100000, Math.floor(game.minAppVersion))),
        enabled: Boolean(game.enabled),
        featured: Boolean(game.featured),
        sortOrder: Math.max(0, Math.min(10000, Math.floor(game.sortOrder))),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: game.id,
        ownerId: uid,
        catalogId,
        title: game.title.trim().slice(0, 80),
        description: game.description.trim().slice(0, 280),
        url: game.url.trim().slice(0, 500),
        thumbnail: game.thumbnail.trim().slice(0, 500),
        category: game.category,
        orientation: game.orientation,
        version: game.version.trim().slice(0, 24),
        minAppVersion: Math.max(1, Math.min(100000, Math.floor(game.minAppVersion))),
        enabled: Boolean(game.enabled),
        featured: Boolean(game.featured),
        sortOrder: Math.max(0, Math.min(10000, Math.floor(game.sortOrder))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function deleteGameCloud(catalogId: string, gameId: string): Promise<void> {
  const path = `catalogs/${catalogId}/games/${gameId}`;
  try {
    await deleteDoc(doc(db, 'catalogs', catalogId, 'games', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
