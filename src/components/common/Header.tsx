import React from 'react';
import {
  Leaf,
  WifiOff,
  RefreshCw,
  Bell,
  User as UserIcon,
  Download,
  Settings as SettingsIcon,
  LogOut,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { SyncState } from '../../lib/sync';

interface HeaderProps {
  syncState: {
    status: SyncState;
    pendingCount: number;
    lastSyncedAt: Date | null;
    errorMessage: string | null;
  };
  onSync: () => void;
  onOpenNotifications: () => void;
  onOpenAuth: () => void;
  onOpenSettings: () => void;
  onInstall: () => void;
  isInstallable: boolean;
  alertCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  syncState,
  onSync,
  onOpenNotifications,
  onOpenAuth,
  onOpenSettings,
  onInstall,
  isInstallable,
  alertCount,
}) => {
  const { user, isDemoUser, signOut } = useAuth();
  const [showUserMenu, setShowUserMenu] = React.useState(false);

  const getSyncBadge = () => {
    if (syncState.status === 'offline') {
      return (
        <span
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-[#F8EED6] text-[#9A6516]"
          title="Working offline. Changes are stored locally."
        >
          <WifiOff className="w-3 h-3" />
          <span>Offline</span>
        </span>
      );
    }
    if (syncState.status === 'syncing') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-[#E3F0DD] text-[#2F5E28]">
          <RefreshCw className="w-3 h-3 animate-spin" />
          <span className="hidden sm:inline">Syncing</span>
        </span>
      );
    }
    if (syncState.status === 'error') {
      return (
        <button
          onClick={onSync}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-[#F9E4E2] text-[#A83835]"
          title={syncState.errorMessage || 'Sync failed. Tap to retry.'}
        >
          <RefreshCw className="w-3 h-3" />
          <span>Retry</span>
        </button>
      );
    }
    if (syncState.pendingCount > 0) {
      return (
        <button
          onClick={onSync}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-[#F8EED6] text-[#9A6516]"
          title="Tap to sync pending changes"
        >
          <RefreshCw className="w-3 h-3" />
          <span>{syncState.pendingCount}</span>
        </button>
      );
    }
    return null;
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-[#FFFDF8] border-b border-[#DDD4C0] px-4 py-3 pt-safe">
      <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#4E8C44] flex items-center justify-center text-white">
            <Leaf className="w-5 h-5" />
          </div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#1F2D1E] m-0">
            Sentinel Pantry
          </h1>
        </div>

        {/* Clean Action Controls */}
        <div className="flex items-center gap-1.5">
          {getSyncBadge()}

          {isInstallable && (
            <button
              onClick={onInstall}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#4E8C44] hover:bg-[#407737] text-white transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}

          <button
            onClick={onOpenNotifications}
            title="Expiration Alerts"
            aria-label="Expiration Alerts"
            className="relative p-2 rounded-lg bg-[#F6F2E9] hover:bg-[#EDE6D6] text-[#566353] hover:text-[#1F2D1E] transition-colors"
          >
            <Bell className="w-4 h-4" />
            {alertCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-[#B8423F] text-[10px] font-bold text-white">
                {alertCount}
              </span>
            )}
          </button>

          <button
            onClick={onOpenSettings}
            title="Settings"
            aria-label="App Settings"
            className="p-2 rounded-lg bg-[#F6F2E9] hover:bg-[#EDE6D6] text-[#566353] hover:text-[#1F2D1E] transition-colors"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>

          {/* Account Menu */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              aria-label="Account Menu"
              className="flex items-center gap-1.5 p-2 rounded-lg bg-[#F6F2E9] hover:bg-[#EDE6D6] text-[#566353] hover:text-[#1F2D1E] transition-colors"
            >
              <UserIcon className="w-4 h-4 text-[#4E8C44]" />
            </button>

            {showUserMenu && (
              <div
                className="absolute right-0 mt-2 w-52 rounded-xl bg-[#FFFDF8] border border-[#DDD4C0] p-2 z-50"
                onClick={() => setShowUserMenu(false)}
              >
                <div className="px-3 py-2 border-b border-[#EDE6D6]">
                  <p className="text-xs font-semibold text-[#1F2D1E] truncate m-0">
                    {user?.email || 'Guest Survivor'}
                  </p>
                  <p className="text-[11px] text-[#4E8C44] font-medium mt-0.5 m-0">
                    {isDemoUser ? 'Local Offline Mode' : 'Cloud Synced'}
                  </p>
                </div>

                <div className="pt-1 space-y-0.5">
                  <button
                    onClick={onSync}
                    disabled={syncState.status === 'syncing'}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#566353] hover:bg-[#F6F2E9] hover:text-[#1F2D1E] rounded-lg transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Sync Now
                  </button>

                  {user && !isDemoUser ? (
                    <button
                      onClick={() => signOut()}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#A83835] hover:bg-[#F9E4E2] rounded-lg transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  ) : (
                    <button
                      onClick={onOpenAuth}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#2F5E28] hover:bg-[#E3F0DD] rounded-lg transition-colors"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Sign In / Register
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
