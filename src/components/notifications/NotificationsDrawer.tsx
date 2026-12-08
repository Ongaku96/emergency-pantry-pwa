import React, { useState, useEffect } from 'react';
import {
  X,
  Bell,
  Mail,
  Send,
  AlertTriangle,
  Clock,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import type { PantryItem } from '../../types/pantry';
import { formatExpirationDisplay } from '../../lib/dateUtils';
import {
  isPushSupported,
  subscribeToPushNotifications,
  sendLocalTestAlert,
  isIosDevice,
  isStandalonePWA,
} from '../../lib/notifications';
import { useAuth } from '../../context/AuthContext';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: PantryItem[];
  onSelectItem: (item: PantryItem) => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onSelectItem,
}) => {
  const { user } = useAuth();
  const [pushStatus, setPushStatus] = useState<string>('idle');
  const [pushMessage, setPushMessage] = useState<string | null>(null);
  const [testSent, setTestSent] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        setPushStatus('subscribed');
      } else if (Notification.permission === 'denied') {
        setPushStatus('denied');
      } else {
        setPushStatus('unsubscribed');
      }
    } else {
      setPushStatus('unsupported');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const expiringOrExpired = items
    .map((item) => ({
      item,
      exp: formatExpirationDisplay(item.expiration_date),
    }))
    .filter((entry) => entry.exp.daysRemaining <= 30)
    .sort((a, b) => a.exp.daysRemaining - b.exp.daysRemaining);

  const handleEnablePush = async () => {
    setPushMessage(null);
    if (!user) {
      setPushMessage('Please sign in or enter demo mode to enable notifications.');
      return;
    }

    if (isIosDevice() && !isStandalonePWA()) {
      setPushMessage(
        'On iOS devices, Web Push requires installing this app to your Home Screen first (Tap Share → Add to Home Screen).'
      );
      return;
    }

    const res = await subscribeToPushNotifications(user.id);
    if (res.success) {
      setPushStatus('subscribed');
      setPushMessage('Push notifications activated on this device.');
    } else {
      setPushMessage(res.error || 'Failed to subscribe to push notifications');
    }
  };

  const handleSendTestPush = async () => {
    const success = await sendLocalTestAlert();
    if (success) {
      setTestSent(true);
      setTimeout(() => setTestSent(false), 4000);
    } else {
      setPushMessage(
        'Could not trigger push notification. Please check browser permissions.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1F2D1E]/40"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#FFFDF8] border-l border-[#DDD4C0] flex flex-col justify-between overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#EDE6D6] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E3F0DD] flex items-center justify-center text-[#4E8C44]">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1F2D1E] m-0">Alerts</h2>
              <p className="text-xs text-[#566353] m-0">
                {expiringOrExpired.length} supplies requiring attention
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close alerts"
            className="p-1.5 rounded-xl text-[#566353] hover:text-[#1F2D1E] hover:bg-[#EDE6D6] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 bg-[#F6F2E9]">
          <div className="space-y-3">
            {/* Web Push Card */}
            <div className="p-3.5 bg-[#FFFDF8] rounded-2xl border border-[#DDD4C0]">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#4E8C44]" />
                  <span className="text-xs font-bold text-[#1F2D1E]">Web Push Alerts</span>
                </div>
                {pushStatus === 'subscribed' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2F5E28] bg-[#E3F0DD] px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" /> Active
                  </span>
                ) : (
                  <span className="text-[11px] text-[#9A6516] font-medium">Inactive</span>
                )}
              </div>

              <p className="text-[11px] text-[#566353] leading-relaxed mb-3 m-0">
                Receive local expiration reminders before supplies go out of date.
              </p>

              {pushMessage && (
                <div className="p-2 mb-3 rounded-lg bg-[#F8EED6] text-[#9A6516] text-xs">
                  {pushMessage}
                </div>
              )}

              <div>
                {pushStatus !== 'subscribed' ? (
                  <button
                    onClick={handleEnablePush}
                    disabled={!isPushSupported()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#4E8C44] hover:bg-[#407737] text-white text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    Enable Web Push
                  </button>
                ) : (
                  <button
                    onClick={handleSendTestPush}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#EDE6D6] hover:bg-[#E3DAC6] text-[#1F2D1E] text-xs font-semibold transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 text-[#4E8C44]" />
                    {testSent ? 'Alert Dispatched!' : 'Send Test Alert'}
                  </button>
                )}
              </div>
            </div>

            {/* Email Digest Card */}
            <div className="p-3.5 bg-[#FFFDF8] rounded-2xl border border-[#DDD4C0]">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#4E8C44]" />
                  <span className="text-xs font-bold text-[#1F2D1E]">Email Digest</span>
                </div>
                <span className="text-[11px] text-[#2F5E28] font-semibold bg-[#E3F0DD] px-2 py-0.5 rounded-full">
                  Daily 08:00
                </span>
              </div>
              <p className="text-[11px] text-[#566353] leading-relaxed m-0">
                Daily check sends a summary for items expiring within 30 days.
              </p>
            </div>
          </div>

          {/* Expiring Items List */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#566353] mb-2.5 m-0">
              Expiring Supplies ({expiringOrExpired.length})
            </h3>

            {expiringOrExpired.length === 0 ? (
              <div className="p-8 text-center bg-[#FFFDF8] rounded-2xl border border-[#DDD4C0]">
                <ShieldCheck className="w-8 h-8 text-[#4E8C44] mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#1F2D1E] m-0">All supplies fresh</p>
                <p className="text-xs text-[#566353] mt-1 m-0">
                  No items expiring within the next 30 days.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {expiringOrExpired.map(({ item, exp }) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      onSelectItem(item);
                      onClose();
                    }}
                    className="p-3 rounded-xl border border-[#DDD4C0] bg-[#FFFDF8] hover:border-[#4E8C44] transition-colors cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {exp.urgency === 'expired' ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-[#B8423F] shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-[#C48B28] shrink-0" />
                        )}
                        <p className="text-xs font-bold text-[#1F2D1E] truncate m-0">{item.name}</p>
                      </div>
                      <p className="text-[11px] text-[#566353] mt-0.5 truncate m-0">
                        {item.quantity} {item.unit}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold border ${exp.colorClasses.bg} ${exp.colorClasses.border}`}
                      >
                        {exp.badgeText}
                      </span>
                      <p className="text-[10px] text-[#7B8576] mt-0.5 m-0">{exp.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
