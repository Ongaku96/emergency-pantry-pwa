import { getSupabase, isSupabaseConfigured } from './supabase';
import {
  putLocalItem,
  putLocalItems,
  deleteLocalItem,
  addToSyncQueue,
  getSyncQueue,
  removeSyncQueueItem,
} from './db';
import type { PantryItem, SyncQueueItem } from '../types/pantry';

export type SyncState = 'idle' | 'syncing' | 'offline' | 'error';

type SyncListener = (state: {
  status: SyncState;
  pendingCount: number;
  lastSyncedAt: Date | null;
  errorMessage: string | null;
}) => void;

class SyncEngine {
  private status: SyncState = 'idle';
  private pendingCount: number = 0;
  private lastSyncedAt: Date | null = null;
  private errorMessage: string | null = null;
  private listeners: Set<SyncListener> = new Set();
  private isSyncInProgress = false;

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

      // Check pending queue count on initialization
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

  public async refreshPendingCount(): Promise<number> {
    try {
      const queue = await getSyncQueue();
      this.pendingCount = queue.length;
      this.notify();
      return this.pendingCount;
    } catch {
      return 0;
    }
  }

  // Triggered automatically on reconnection
  private async autoSync() {
    const storedUserId = localStorage.getItem('sentinel_current_user_id');
    if (storedUserId) {
      await this.sync(storedUserId);
    }
  }

  /**
   * Save an item locally first (Instant UI response), then sync to Supabase
   */
  public async saveItem(item: PantryItem, isNew: boolean): Promise<void> {
    // 1. Mark transient status
    const itemToStore: PantryItem = {
      ...item,
      updated_at: new Date().toISOString(),
      _sync_status: navigator.onLine && isSupabaseConfigured() ? 'synced' : isNew ? 'pending_insert' : 'pending_update',
    };

    // 2. Write immediately to local IndexedDB
    await putLocalItem(itemToStore);

    // 3. Queue mutation
    await addToSyncQueue(isNew ? 'INSERT' : 'UPDATE', itemToStore);
    await this.refreshPendingCount();

    // 4. If online & configured, attempt direct sync
    if (navigator.onLine && isSupabaseConfigured()) {
      this.sync(item.user_id);
    }
  }

  /**
   * Delete an item locally first, then queue deletion
   */
  public async removeItem(item: PantryItem): Promise<void> {
    // 1. Delete from local IndexedDB immediately
    await deleteLocalItem(item.id);

    // 2. Queue deletion
    await addToSyncQueue('DELETE', item);
    await this.refreshPendingCount();

    // 3. If online & configured, attempt direct sync
    if (navigator.onLine && isSupabaseConfigured()) {
      this.sync(item.user_id);
    }
  }

  /**
   * Complete 2-way sync: flushes local queue to Supabase, then pulls remote items
   */
  public async sync(userId: string): Promise<{ success: boolean; error?: string }> {
    if (!navigator.onLine) {
      this.status = 'offline';
      this.notify();
      return { success: false, error: 'Device is offline' };
    }

    if (!isSupabaseConfigured()) {
      this.status = 'idle';
      this.notify();
      return { success: true }; // Running in local demo/mock mode
    }

    if (this.isSyncInProgress) {
      return { success: true };
    }

    this.isSyncInProgress = true;
    this.status = 'syncing';
    this.errorMessage = null;
    this.notify();

    try {
      const supabase = getSupabase();
      const queue: SyncQueueItem[] = await getSyncQueue();

      // Step A: Replay mutations in order
      for (const queueItem of queue) {
        try {
          if (queueItem.action === 'INSERT' || queueItem.action === 'UPDATE') {
            const { _sync_status, ...cleanPayload } = queueItem.payload;
            const { error } = await supabase.from('pantry_items').upsert({
              id: cleanPayload.id,
              user_id: cleanPayload.user_id,
              name: cleanPayload.name,
              category: cleanPayload.category,
              quantity: cleanPayload.quantity,
              unit: cleanPayload.unit,
              expiration_date: cleanPayload.expiration_date,
              notes: cleanPayload.notes,
              updated_at: new Date().toISOString(),
            });

            if (error) throw error;
          } else if (queueItem.action === 'DELETE') {
            const { error } = await supabase
              .from('pantry_items')
              .delete()
              .eq('id', queueItem.item_id);

            if (error) throw error;
          }

          // Successfully pushed, remove from local queue
          if (queueItem.id) {
            await removeSyncQueueItem(queueItem.id);
          }
        } catch (err: unknown) {
          const errorMsg = err instanceof Error ? err.message : 'Unknown mutation sync error';
          console.error('Failed to sync item:', queueItem, errorMsg);
          // Don't remove from queue so it can be retried later
        }
      }

      await this.refreshPendingCount();

      // Step B: Pull remote items from Supabase
      const { data: remoteItems, error: fetchError } = await supabase
        .from('pantry_items')
        .select('*')
        .eq('user_id', userId)
        .order('expiration_date', { ascending: true });

      if (fetchError) throw fetchError;

      if (remoteItems) {
        // Tag remote items as synced
        const formattedRemote: PantryItem[] = remoteItems.map((item) => ({
          ...item,
          _sync_status: 'synced',
        }));

        // Merge with local: if a local item has pending mutations, keep local copy
        const currentQueue = await getSyncQueue();
        const pendingItemIds = new Set(currentQueue.map((q) => q.item_id));

        const finalItemsToStore = formattedRemote.filter(
          (rem) => !pendingItemIds.has(rem.id)
        );

        await putLocalItems(finalItemsToStore);
      }

      this.lastSyncedAt = new Date();
      this.status = 'idle';
      this.errorMessage = null;
      this.notify();
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sync failed';
      this.status = 'error';
      this.errorMessage = msg;
      this.notify();
      return { success: false, error: msg };
    } finally {
      this.isSyncInProgress = false;
    }
  }
}

export const syncEngine = new SyncEngine();
