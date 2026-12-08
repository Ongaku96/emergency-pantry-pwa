import React from 'react';
import { WifiOff, CloudCheck } from 'lucide-react';

interface OfflineBannerProps {
  isOnline: boolean;
  pendingCount: number;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({ isOnline, pendingCount }) => {
  if (isOnline && pendingCount === 0) return null;

  if (!isOnline) {
    return (
      <div className="bg-[#F8EED6] border-b border-[#E4D1A5] px-4 py-2 text-[#9A6516] text-xs flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 max-w-2xl mx-auto w-full">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>
            <strong>Offline Mode:</strong> Changes are saved locally.
          </span>
          {pendingCount > 0 && (
            <span className="ml-auto shrink-0 bg-[#FFFDF8] text-[#9A6516] font-semibold px-2 py-0.5 rounded-full text-[11px]">
              {pendingCount} queued
            </span>
          )}
        </div>
      </div>
    );
  }

  if (pendingCount > 0) {
    return (
      <div className="bg-[#E3F0DD] border-b border-[#B8D8AE] px-4 py-1.5 text-[#2F5E28] text-xs">
        <div className="flex items-center gap-2 max-w-2xl mx-auto w-full">
          <CloudCheck className="w-3.5 h-3.5 shrink-0" />
          <span>{pendingCount} local changes pending sync.</span>
        </div>
      </div>
    );
  }

  return null;
};
