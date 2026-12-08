import { getSupabase, isSupabaseConfigured } from './supabase';
import { setKeyValue } from './db';

// Fallback or demo VAPID public key (Standard Web Push uncompressed P-256 public key in base64url)
// User can replace with their custom generated VAPID public key in Settings or .env
export const DEFAULT_VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigator as any).standalone === true
  );
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) return 'denied';
  return await Notification.requestPermission();
}

export async function subscribeToPushNotifications(userId: string): Promise<{
  success: boolean;
  subscription?: PushSubscription;
  error?: string;
}> {
  try {
    if (!isPushSupported()) {
      return { success: false, error: 'Push notifications are not supported on this browser.' };
    }

    if (isIosDevice() && !isStandalonePWA()) {
      return {
        success: false,
        error:
          'On iOS, push notifications require adding this app to your Home Screen first (Share > Add to Home Screen).',
      };
    }

    const permission = await requestNotificationPermission();
    if (permission !== 'granted') {
      return { success: false, error: 'Notification permission was denied.' };
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      const convertedKey = urlBase64ToUint8Array(DEFAULT_VAPID_PUBLIC_KEY);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedKey,
      });
    }

    // Extract keys
    const p256dhKey = subscription.getKey('p256dh');
    const authKey = subscription.getKey('auth');

    const p256dh = p256dhKey ? btoa(String.fromCharCode(...new Uint8Array(p256dhKey))) : '';
    const auth = authKey ? btoa(String.fromCharCode(...new Uint8Array(authKey))) : '';

    const payload = {
      user_id: userId,
      endpoint: subscription.endpoint,
      p256dh,
      auth,
      user_agent: navigator.userAgent,
      updated_at: new Date().toISOString(),
    };

    // Save locally to IndexedDB
    await setKeyValue('active_push_subscription', payload);

    // Save to Supabase if configured
    if (isSupabaseConfigured()) {
      const supabase = getSupabase();
      const { error } = await supabase.from('push_subscriptions').upsert(payload, {
        onConflict: 'endpoint',
      });
      if (error) {
        console.warn('Could not sync push subscription to Supabase:', error.message);
      }
    }

    return { success: true, subscription };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown push subscription error';
    return { success: false, error: errorMsg };
  }
}

export async function unsubscribeFromPush(userId?: string): Promise<boolean> {
  try {
    if (!isPushSupported()) return true;
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      const endpoint = subscription.endpoint;
      await subscription.unsubscribe();

      if (isSupabaseConfigured() && userId) {
        const supabase = getSupabase();
        await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint);
      }
    }
    await setKeyValue('active_push_subscription', null);
    return true;
  } catch (err) {
    console.error('Failed to unsubscribe:', err);
    return false;
  }
}

/**
 * Triggers an immediate local test push notification via the Service Worker
 */
export async function sendLocalTestAlert(): Promise<boolean> {
  try {
    if (!('Notification' in window)) return false;
    
    if (Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return false;
    }

    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification('🛡️ Sentinel Pantry Alert', {
      body: '⚠️ 3 emergency items expiring within 30 days! Tap to review pantry supplies.',
      icon: '/pwa-192x192.png',
      badge: '/badge-72x72.png',
      tag: 'pantry-expiration-test',
      data: { url: '/' },
    });
    return true;
  } catch (err) {
    console.error('Local alert failed:', err);
    return false;
  }
}
