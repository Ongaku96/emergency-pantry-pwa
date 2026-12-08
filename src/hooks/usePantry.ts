import { useState, useEffect, useCallback } from 'react';
import type { PantryItem } from '../types/pantry';
import { getLocalItems, putLocalItem, getKeyValue, setKeyValue } from '../lib/db';
import { syncEngine, type SyncState } from '../lib/sync';
import { getDaysRemaining } from '../lib/dateUtils';
import { useAuth, DEMO_USER_ID } from '../context/AuthContext';

// Default seed sample data for first-time Demo / Local usage
const SEED_ITEMS: Omit<PantryItem, 'id' | 'user_id'>[] = [
  {
    name: 'Bottled Spring Water (6x 1.5L Packs)',
    category: 'Water & Drinks',
    quantity: 12,
    unit: 'bottles',
    expiration_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: 'Primary drinking water reserves. Shelf B1.',
  },
  {
    name: 'Canned Wild Salmon in Olive Oil',
    category: 'Canned Goods',
    quantity: 16,
    unit: 'cans',
    expiration_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: 'Expiring in 2 weeks! Consume or rotate.',
  },
  {
    name: 'White Long Grain Rice (Vacuum Packed)',
    category: 'Grains & Pasta',
    quantity: 10,
    unit: 'kg',
    expiration_date: new Date(Date.now() + 730 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: 'Stored in 5-gallon food-grade bucket with oxygen absorbers.',
  },
  {
    name: 'Electrolyte Hydration Powder (30pk)',
    category: 'Water & Drinks',
    quantity: 4,
    unit: 'boxes',
    expiration_date: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: 'Critical for fever or dehydration.',
  },
  {
    name: 'Freeze-Dried Beef Stew MRE Pouches',
    category: 'Freeze-Dried & MREs',
    quantity: 8,
    unit: 'pouches',
    expiration_date: new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: '25-year shelf life. Mountain House emergency pack.',
  },
  {
    name: 'Trauma First Aid Kit (QuickClot & Bandages)',
    category: 'First Aid & Meds',
    quantity: 2,
    unit: 'packs',
    expiration_date: new Date(Date.now() + 450 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: 'Top shelf emergency duffel bag.',
  },
  {
    name: 'High-Calorie Peanut Butter Spread',
    category: 'Snacks & Energy',
    quantity: 6,
    unit: 'units',
    expiration_date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: 'Expired 3 days ago! Check seal and rotate.',
  },
];

export function usePantry() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const userId = user?.id || DEMO_USER_ID;

  const [items, setItems] = useState<PantryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<{
    status: SyncState;
    pendingCount: number;
    lastSyncedAt: Date | null;
    errorMessage: string | null;
  }>(syncEngine.getState());

  // Reload items from local IndexedDB
  const reloadFromDB = useCallback(async () => {
    try {
      let local = await getLocalItems(userId);
      const alreadySeeded = await getKeyValue<boolean>(`seeded:${userId}`);

      // Auto-seed ONLY once for local/demo mode if never seeded before
      if (local.length === 0 && !alreadySeeded && !isAuthenticated) {
        const nowIso = new Date().toISOString();
        const seeded: PantryItem[] = SEED_ITEMS.map((item) => ({
          ...item,
          id: crypto.randomUUID(),
          user_id: userId,
          created_at: nowIso,
          updated_at: nowIso,
          _sync_status: 'synced',
        }));
        for (const s of seeded) {
          await putLocalItem(s);
        }
        await setKeyValue(`seeded:${userId}`, true);
        local = seeded;
      } else if (local.length > 0 && !alreadySeeded) {
        await setKeyValue(`seeded:${userId}`, true);
      }

      setItems(local);
    } catch (err) {
      console.error('Error reading items from DB:', err);
    } finally {
      setLoading(false);
    }
  }, [userId, isAuthenticated]);

  // Subscribe to sync state changes & load DB once auth finishes hydrating
  useEffect(() => {
    if (authLoading) return;

    reloadFromDB();
    syncEngine.refreshPendingCount(userId);

    const unsubscribe = syncEngine.subscribe((state) => {
      setSyncState(state);
      if (state.status === 'idle' || state.status === 'error') {
        reloadFromDB();
      }
    });

    if (navigator.onLine && isAuthenticated) {
      syncEngine.sync(userId).then(() => reloadFromDB());
    }

    return () => {
      unsubscribe();
    };
  }, [authLoading, userId, isAuthenticated, reloadFromDB]);

  const addItem = async (itemData: Omit<PantryItem, 'id' | 'user_id'>) => {
    const nowIso = new Date().toISOString();
    const newItem: PantryItem = {
      ...itemData,
      id: crypto.randomUUID(),
      user_id: userId,
      created_at: nowIso,
      updated_at: nowIso,
    };

    await setKeyValue(`seeded:${userId}`, true);
    setItems((prev) => [newItem, ...prev]);

    await syncEngine.saveItem(newItem, true, isAuthenticated);
    await reloadFromDB();
  };

  const updateItem = async (item: PantryItem) => {
    const updated: PantryItem = {
      ...item,
      updated_at: new Date().toISOString(),
    };

    setItems((prev) => prev.map((it) => (it.id === item.id ? updated : it)));
    await syncEngine.saveItem(updated, false, isAuthenticated);
    await reloadFromDB();
  };

  const deleteItem = async (item: PantryItem) => {
    await setKeyValue(`seeded:${userId}`, true);
    setItems((prev) => prev.filter((it) => it.id !== item.id));
    await syncEngine.removeItem(item, isAuthenticated);
    await reloadFromDB();
  };

  const adjustQuantity = async (itemId: string, delta: number) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;

    const newQty = Math.max(0, Number((item.quantity + delta).toFixed(2)));
    if (newQty === 0) {
      await deleteItem(item);
    } else {
      await updateItem({ ...item, quantity: newQty });
    }
  };

  const setItemQuantity = async (itemId: string, quantity: number) => {
    const item = items.find((i) => i.id === itemId);
    if (!item || !Number.isFinite(quantity) || quantity <= 0) return;

    const rounded = Number(quantity.toFixed(2));
    if (rounded !== item.quantity) {
      await updateItem({ ...item, quantity: rounded });
    }
  };

  const syncNow = async () => {
    await syncEngine.sync(userId);
    await reloadFromDB();
  };

  // Compute Survival & Pantry Analytics
  const stats = (() => {
    let expiredCount = 0;
    let expiringSoonCount = 0;
    let expiringThisWeekCount = 0;
    let goodCount = 0;
    let totalUnits = 0;
    let waterLiters = 0;

    for (const item of items) {
      totalUnits += Number(item.quantity) || 0;
      const days = getDaysRemaining(item.expiration_date);

      if (days < 0) {
        expiredCount++;
      } else if (days <= 7) {
        expiringThisWeekCount++;
        expiringSoonCount++;
      } else if (days <= 30) {
        expiringSoonCount++;
      } else {
        goodCount++;
      }

      if (item.category === 'Water & Drinks') {
        const qty = Number(item.quantity) || 0;
        if (item.unit === 'liters') {
          waterLiters += qty;
        } else if (item.unit === 'gallons') {
          waterLiters += qty * 3.785;
        } else if (item.unit === 'bottles') {
          waterLiters += qty * 1.5;
        }
      }
    }

    const dailyWaterDemand = 7.6;
    const waterDaysCovered = Math.floor(waterLiters / dailyWaterDemand);

    let score = 30;
    if (items.length >= 5) score += 20;
    if (waterDaysCovered >= 3) score += 15;
    if (waterDaysCovered >= 7) score += 10;
    if (expiredCount === 0 && items.length > 0) score += 15;
    else if (expiredCount > 0) score -= Math.min(20, expiredCount * 5);
    if (expiringSoonCount === 0) score += 10;
    score = Math.max(10, Math.min(100, score));

    return {
      totalItems: items.length,
      totalUnits: Math.round(totalUnits),
      expiredCount,
      expiringSoonCount,
      expiringThisWeekCount,
      goodCount,
      waterLiters: Math.round(waterLiters),
      waterDaysCovered,
      readinessScore: score,
    };
  })();

  return {
    items,
    loading,
    syncState,
    addItem,
    updateItem,
    deleteItem,
    adjustQuantity,
    setItemQuantity,
    syncNow,
    stats,
  };
}
