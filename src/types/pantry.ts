export type PantryCategory =
  | 'Canned Goods'
  | 'Grains & Pasta'
  | 'Water & Drinks'
  | 'Freeze-Dried & MREs'
  | 'First Aid & Meds'
  | 'Snacks & Energy'
  | 'Hygiene & Sanitation'
  | 'Cooking & Fuel'
  | 'Other';

export const PANTRY_CATEGORIES: PantryCategory[] = [
  'Canned Goods',
  'Grains & Pasta',
  'Water & Drinks',
  'Freeze-Dried & MREs',
  'First Aid & Meds',
  'Snacks & Energy',
  'Hygiene & Sanitation',
  'Cooking & Fuel',
  'Other',
];

export type UnitType =
  | 'cans'
  | 'bottles'
  | 'packs'
  | 'boxes'
  | 'liters'
  | 'gallons'
  | 'kg'
  | 'lbs'
  | 'pouches'
  | 'units';

export const COMMON_UNITS: UnitType[] = [
  'cans',
  'bottles',
  'packs',
  'boxes',
  'liters',
  'gallons',
  'kg',
  'lbs',
  'pouches',
  'units',
];

export interface PantryItem {
  id: string;
  user_id: string;
  name: string;
  category: PantryCategory;
  quantity: number;
  unit: UnitType | string;
  expiration_date: string; // YYYY-MM-DD
  notes?: string;
  created_at?: string;
  updated_at?: string;
  // Local transient status for sync visualization
  _sync_status?: 'synced' | 'pending_insert' | 'pending_update' | 'pending_delete';
}

export type ExpirationUrgency = 'expired' | 'critical' | 'warning' | 'good';

export interface SyncQueueItem {
  id?: number;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  item_id: string;
  payload: PantryItem;
  timestamp: number;
}

export interface UserNotificationSettings {
  user_id: string;
  email_notifications_enabled: boolean;
  push_notifications_enabled: boolean;
  alert_threshold_days: number;
  updated_at?: string;
}

export interface PushSubscriptionRecord {
  id?: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_agent?: string;
  created_at?: string;
  updated_at?: string;
}
