import { getSupabase, isSupabaseConfigured } from './supabase';
import {
  getLocalItems,
  putLocalItem,
  putLocalItems,
  deleteLocalItem,
  addToSyncQueue,
  getSyncQueue,
  removeSyncQueueItem,
  removeSyncQueueItemsForItem,
  setKeyValue,
} from './db';
import { DEMO_USER_ID } from '../context/AuthContext';
import type { PantryItem, SyncQueueItem } from '../types/pantry';

export type SyncState = 'idle' | 'syncing' | 'offline' | 'error';

type SyncListener = (state: {
  status: SyncState;
  pendingCount: number;
  lastSyncedAt: Date | null;
  errorMessage: string | null;
}) => void;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class SyncEngine {
  private status: SyncState = 'idle';
  private pendingCount: number = 0;
  private lastSyncedAt: Date | null = null;
  private errorMessage: string | null = null;
  private listeners: Set<SyncListener> = new Set();
  private isSyncInProgress = false;
  private syncRequestedAgain = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.status = navigator.onLine ? 'idle' : 'offline';
      window.addEventListener('online', () => {
        this.status = 'idle';
        this.notify();
        this.autoSync();
      });
      window.addEventListener('offline', () => {
        this.status = 'offline';
        this.notify();
      });

      this.refreshPendingCount();
    }
  }

  public subscribe(listener: SyncListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  public getState() {
    return {
      status: this.status,
      pendingCount: this.pendingCount,
      lastSyncedAt: this.lastSyncedAt,
      errorMessage: this.errorMessage,
    };
  }

  private notify() {
    const state = this.getState();
    this.listeners.forEach((listener) => listener(state));
  }

  private async purgeDemoQueueItems(): Promise<SyncQueueItem[]> {
    const queue = await getSyncQueue();
    const valid: SyncQueueItem[] = [];
    for (const q of queue) {
      if (q.payload?.user_id === DEMO_USER_ID) {
        if (q.id !== undefined) {
          await removeSyncQueueItem(q.id);
        }
      } else {
        valid.push(q);
      }
    }
    return valid;
  }

  public async refreshPendingCount(activeUserId?: string): Promise<number> {
    try {
      const queue = await this.purgeDemoQueueItems();
      const targetUserId =
        activeUserId ??
        (typeof window !== 'undefined'
          ? localStorage.getItem('sentinel_current_user_id') || undefined
          : undefined);

      if (!isSupabaseConfigured() || targetUserId === DEMO_USER_ID) {
        this.pendingCount = 0;
      } else if (targetUserId) {
        this.pendingCount = queue.filter((q) => q.payload?.user_id === targetUserId).length;
      } else {
        this.pendingCount = queue.length;
      }
      this.notify();
      return this.pendingCount;
    } catch {
      return 0;
    }
  }

  private async autoSync() {
    const storedUserId = localStorage.getItem('sentinel_current_user_id');
    if (storedUserId && storedUserId !== DEMO_USER_ID) {
      await this.sync(storedUserId);
    }
  }

  /**
   * Save an item locally first (Instant UI response), then sync to Supabase if authenticated
   */
  public async saveItem(
    item: PantryItem,
    isNew: boolean,
    canCloudSync: boolean = false
  ): Promise<void> {
    const shouldQueueCloud =
      canCloudSync && isSupabaseConfigured() && item.user_id !== DEMO_USER_ID;

    if (!shouldQueueCloud) {
      const localItem: PantryItem = {
        ...item,
        updated_at: new Date().toISOString(),
        _sync_status: 'synced',
      };
      await putLocalItem(localItem);
      await removeSyncQueueItemsForItem(item.id);
      await this.refreshPendingCount(item.user_id);
      return;
    }

    const queue = await getSyncQueue();
    const existingForItem = queue.filter((q) => q.item_id === item.id);
    const hasPendingInsert = existingForItem.some((q) => q.action === 'INSERT');
    const effectiveAction: 'INSERT' | 'UPDATE' = isNew || hasPendingInsert ? 'INSERT' : 'UPDATE';

    const itemToStore: PantryItem = {
      ...item,
      updated_at: new Date().toISOString(),
      _sync_status: navigator.onLine
        ? 'synced'
        : effectiveAction === 'INSERT'
        ? 'pending_insert'
        : 'pending_update',
    };

    await putLocalItem(itemToStore);
    await removeSyncQueueItemsForItem(item.id);
    await addToSyncQueue(effectiveAction, itemToStore);
    await this.refreshPendingCount(item.user_id);

    if (navigator.onLine) {
      void this.sync(item.user_id);
    }
  }

  /**
   * Delete an item locally first, then queue deletion if authenticated
   */
  public async removeItem(item: PantryItem, canCloudSync: boolean = false): Promise<void> {
    await deleteLocalItem(item.id);

    const shouldQueueCloud =
      canCloudSync && isSupabaseConfigured() && item.user_id !== DEMO_USER_ID;

    if (!shouldQueueCloud) {
      await removeSyncQueueItemsForItem(item.id);
      await this.refreshPendingCount(item.user_id);
      return;
    }

    const queue = await getSyncQueue();
    const hasPendingInsert = queue.some(
      (q) => q.item_id === item.id && q.action === 'INSERT'
    );

    // Coalesce: if item was created offline and never reached Supabase, simply cancel its INSERT
    await removeSyncQueueItemsForItem(item.id);
    if (!hasPendingInsert) {
      await addToSyncQueue('DELETE', item);
    }

    await this.refreshPendingCount(item.user_id);

    if (navigator.onLine) {
      void this.sync(item.user_id);
    }
  }

  /**
   * Complete 2-way sync: flushes local queue to Supabase, then pulls & reconciles remote items
   */
  public async sync(userId: string): Promise<{ success: boolean; error?: string }> {
    if (!navigator.onLine) {
      this.status = 'offline';
      this.notify();
      return { success: false, error: 'Device is offline' };
    }

    if (!isSupabaseConfigured() || userId === DEMO_USER_ID) {
      await this.refreshPendingCount(userId);
      this.status = 'idle';
      this.errorMessage = null;
      this.notify();
      return { success: true };
    }

    const supabase = getSupabase();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user || session.user.id !== userId) {
      await this.refreshPendingCount(userId);
      this.status = 'idle';
      this.errorMessage = null;
      this.notify();
      return { success: true };
    }

    if (this.isSyncInProgress) {
      this.syncRequestedAgain = true;
      return { success: true };
    }

    this.isSyncInProgress = true;
    this.status = 'syncing';
    this.errorMessage = null;
    this.notify();

    let mutationError: string | null = null;

    try {
      const allQueue = await this.purgeDemoQueueItems();
      const userQueue = allQueue.filter((q) => q.payload?.user_id === userId);

      // Step A: Replay mutations for this authenticated user in chronological order
      for (const queueItem of userQueue) {
        try {
          const isValidUuid = UUID_REGEX.test(queueItem.item_id);

          if (!isValidUuid) {
            if (queueItem.action === 'DELETE') {
              // Legacy non-UUID seed item cannot exist in Postgres UUID column
              if (queueItem.id !== undefined) {
                await removeSyncQueueItem(queueItem.id);
              }
              continue;
            }
            // Remap legacy non-UUID item to a valid UUID so it can sync cleanly
            const newId = crypto.randomUUID();
            await deleteLocalItem(queueItem.item_id);
            const migratedPayload: PantryItem = {
              ...queueItem.payload,
              id: newId,
              user_id: userId,
              _sync_status: 'synced',
              updated_at: new Date().toISOString(),
            };
            await putLocalItem(migratedPayload);

            const { error } = await supabase.from('pantry_items').upsert(
              {
                id: migratedPayload.id,
                user_id: userId,
                name: migratedPayload.name,
                category: migratedPayload.category,
                quantity: migratedPayload.quantity,
                unit: migratedPayload.unit,
                expiration_date: migratedPayload.expiration_date,
                notes: migratedPayload.notes ?? null,
                updated_at: migratedPayload.updated_at,
              },
              { onConflict: 'id' }
            );
            if (error) throw error;

            if (queueItem.id !== undefined) {
              await removeSyncQueueItem(queueItem.id);
            }
            continue;
          }

          if (queueItem.action === 'INSERT' || queueItem.action === 'UPDATE') {
            const { _sync_status: _, ...cleanPayload } = queueItem.payload;
            const nowIso = new Date().toISOString();
            const { error } = await supabase.from('pantry_items').upsert(
              {
                id: cleanPayload.id,
                user_id: userId,
                name: cleanPayload.name,
                category: cleanPayload.category,
                quantity: cleanPayload.quantity,
                unit: cleanPayload.unit,
                expiration_date: cleanPayload.expiration_date,
                notes: cleanPayload.notes ?? null,
                updated_at: nowIso,
              },
              { onConflict: 'id' }
            );

            if (error) throw error;

            await putLocalItem({
              ...cleanPayload,
              user_id: userId,
              updated_at: nowIso,
              _sync_status: 'synced',
            });
          } else if (queueItem.action === 'DELETE') {
            const { error } = await supabase
              .from('pantry_items')
              .delete()
              .eq('id', queueItem.item_id)
              .eq('user_id', userId);

            if (error) throw error;
          }

          if (queueItem.id !== undefined) {
            await removeSyncQueueItem(queueItem.id);
          }
        } catch (err: unknown) {
          const errorMsg = err instanceof Error ? err.message : 'Unknown mutation sync error';
          console.error('Failed to sync item:', queueItem, errorMsg);
          mutationError = errorMsg;
        }
      }

      await this.refreshPendingCount(userId);

      // Step B: Pull remote items from Supabase and reconcile deletions
      const { data: remoteItems, error: fetchError } = await supabase
        .from('pantry_items')
        .select('*')
        .eq('user_id', userId)
        .order('expiration_date', { ascending: true });

      if (fetchError) throw fetchError;

      if (remoteItems) {
        const currentQueue = (await getSyncQueue()).filter(
          (q) => q.payload?.user_id === userId
        );
        const pendingItemIds = new Set(currentQueue.map((q) => q.item_id));
        const remoteIds = new Set(remoteItems.map((r) => r.id));

        const formattedRemote: PantryItem[] = remoteItems
          .filter((rem) => !pendingItemIds.has(rem.id))
          .map((item) => ({
            ...item,
            notes: item.notes ?? undefined,
            _sync_status: 'synced',
          }));

        await putLocalItems(formattedRemote);

        // Remove stale local items that were deleted remotely
        const localItems = await getLocalItems(userId);
        for (const localItem of localItems) {
          if (!remoteIds.has(localItem.id) && !pendingItemIds.has(localItem.id)) {
            await deleteLocalItem(localItem.id);
          }
        }

        if (remoteItems.length > 0) {
          await setKeyValue(`seeded:${userId}`, true);
        }
      }

      this.lastSyncedAt = new Date();
      this.status = mutationError ? 'error' : 'idle';
      this.errorMessage = mutationError;
      this.notify();
      return { success: !mutationError, error: mutationError ?? undefined };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sync failed';
      this.status = 'error';
      this.errorMessage = msg;
      this.notify();
      return { success: false, error: msg };
    } finally {
      this.isSyncInProgress = false;
      if (this.syncRequestedAgain) {
        this.syncRequestedAgain = false;
        void this.sync(userId);
      }
    }
  }
}

export const syncEngine = new SyncEngine();
