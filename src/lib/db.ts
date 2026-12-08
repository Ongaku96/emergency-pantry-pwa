import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { PantryItem, SyncQueueItem } from '../types/pantry';

const DB_NAME = 'sentinel_emergency_pantry_db';
const DB_VERSION = 1;

interface SentinelDB extends DBSchema {
  items: {
    key: string;
    value: PantryItem;
    indexes: {
      'by-user': string;
      'by-category': string;
      'by-expiration': string;
    };
  };
  sync_queue: {
    key: number;
    value: SyncQueueItem;
    indexes: {
      'by-timestamp': number;
    };
  };
  keyval: {
    key: string;
    value: unknown;
  };
}

let dbPromise: Promise<IDBPDatabase<SentinelDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<SentinelDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SentinelDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Items store
        if (!db.objectStoreNames.contains('items')) {
          const itemStore = db.createObjectStore('items', { keyPath: 'id' });
          itemStore.createIndex('by-user', 'user_id');
          itemStore.createIndex('by-category', 'category');
          itemStore.createIndex('by-expiration', 'expiration_date');
        }

        // Sync queue store
        if (!db.objectStoreNames.contains('sync_queue')) {
          const syncStore = db.createObjectStore('sync_queue', {
            keyPath: 'id',
            autoIncrement: true,
          });
          syncStore.createIndex('by-timestamp', 'timestamp');
        }

        // Key-value store
        if (!db.objectStoreNames.contains('keyval')) {
          db.createObjectStore('keyval');
        }
      },
    });
  }
  return dbPromise;
}

// Item repository functions
export async function getLocalItems(userId: string): Promise<PantryItem[]> {
  const db = await getDB();
  const tx = db.transaction('items', 'readonly');
  const index = tx.store.index('by-user');
  const items = await index.getAll(userId);
  await tx.done;
  return items;
}

export async function putLocalItem(item: PantryItem): Promise<void> {
  const db = await getDB();
  await db.put('items', item);
}

export async function putLocalItems(items: PantryItem[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('items', 'readwrite');
  for (const item of items) {
    await tx.store.put(item);
  }
  await tx.done;
}

export async function deleteLocalItem(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('items', id);
}

export async function clearLocalItems(userId?: string): Promise<void> {
  const db = await getDB();
  if (!userId) {
    await db.clear('items');
    return;
  }
  const tx = db.transaction('items', 'readwrite');
  const index = tx.store.index('by-user');
  let cursor = await index.openCursor(userId);
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

// Sync queue functions
export async function addToSyncQueue(
  action: 'INSERT' | 'UPDATE' | 'DELETE',
  item: PantryItem
): Promise<number> {
  const db = await getDB();
  return await db.add('sync_queue', {
    action,
    item_id: item.id,
    payload: item,
    timestamp: Date.now(),
  });
}

export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await getDB();
  const tx = db.transaction('sync_queue', 'readonly');
  const index = tx.store.index('by-timestamp');
  const queue = await index.getAll();
  await tx.done;
  return queue;
}

export async function removeSyncQueueItem(id: number): Promise<void> {
  const db = await getDB();
  await db.delete('sync_queue', id);
}

export async function clearSyncQueue(): Promise<void> {
  const db = await getDB();
  await db.clear('sync_queue');
}

export async function removeSyncQueueItemsForItem(itemId: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('sync_queue', 'readwrite');
  let cursor = await tx.store.openCursor();
  while (cursor) {
    if (cursor.value.item_id === itemId) {
      await cursor.delete();
    }
    cursor = await cursor.continue();
  }
  await tx.done;
}

export async function resetLocalDatabase(): Promise<void> {
  const db = await getDB();
  await Promise.all([
    db.clear('items'),
    db.clear('sync_queue'),
    db.clear('keyval'),
  ]);
}

// Key-value store helper
export async function setKeyValue(key: string, value: unknown): Promise<void> {
  const db = await getDB();
  await db.put('keyval', value, key);
}

export async function getKeyValue<T>(key: string): Promise<T | undefined> {
  const db = await getDB();
  return (await db.get('keyval', key)) as T | undefined;
}
