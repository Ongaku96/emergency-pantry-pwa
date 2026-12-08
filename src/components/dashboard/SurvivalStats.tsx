import React from 'react';
import {
  Droplet,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Package,
  ArrowRight,
} from 'lucide-react';

interface SurvivalStatsProps {
  stats: {
    totalItems: number;
    totalUnits: number;
    expiredCount: number;
    expiringSoonCount: number;
    expiringThisWeekCount: number;
    goodCount: number;
    waterLiters: number;
    waterDaysCovered: number;
    readinessScore: number;
  };
  onFilterUrgency: (urgency: 'all' | 'expired' | 'critical' | 'warning' | 'good') => void;
  onOpenPantryList: () => void;
}

export const SurvivalStats: React.FC<SurvivalStatsProps> = ({
  stats,
  onFilterUrgency,
  onOpenPantryList,
}) => {
  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#1F2D1E] m-0">Pantry Dashboard</h2>
          <p className="text-xs text-[#566353] mt-0.5 m-0">
            Preparedness overview & rotation summary
          </p>
        </div>
        <button
          onClick={onOpenPantryList}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E3F0DD] hover:bg-[#D5E8CD] text-[#2F5E28] text-xs font-semibold transition-colors"
        >
          <span>View Items</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2x2 Flat Metric Grid */}
      <div className="grid grid-cols-2 gap-3">
        {/* 1. Readiness Score */}
        <div className="bg-[#FFFDF8] rounded-2xl p-4 border border-[#DDD4C0] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#566353]">Readiness</span>
            <ShieldCheck className="w-4 h-4 text-[#4E8C44]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#1F2D1E]">
              {stats.readinessScore}%
            </span>
            <span className="text-xs font-medium text-[#4E8C44]">
              {stats.readinessScore >= 80
                ? 'Ready'
                : stats.readinessScore >= 50
                ? 'Moderate'
                : 'Low'}
            </span>
          </div>
          <div className="w-full bg-[#EDE6D6] h-2 rounded-full mt-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                stats.readinessScore >= 75
                  ? 'bg-[#4E8C44]'
                  : stats.readinessScore >= 50
                  ? 'bg-[#C48B28]'
                  : 'bg-[#B8423F]'
              }`}
              style={{ width: `${stats.readinessScore}%` }}
            />
          </div>
        </div>

        {/* 2. Water Reserves */}
        <div className="bg-[#FFFDF8] rounded-2xl p-4 border border-[#DDD4C0] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#566353]">Water Reserves</span>
            <Droplet className="w-4 h-4 text-[#4E8C44]" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#1F2D1E]">
              {stats.waterLiters}
            </span>
            <span className="text-xs font-medium text-[#566353]">Liters</span>
          </div>
          <p className="text-xs text-[#4E8C44] font-medium mt-2 m-0">
            ~{stats.waterDaysCovered} days covered
          </p>
        </div>

        {/* 3. Expiring Within 30 Days */}
        <button
          type="button"
          onClick={() => onFilterUrgency('warning')}
          className="text-left bg-[#FFFDF8] hover:bg-[#FBF7EE] rounded-2xl p-4 border border-[#DDD4C0] flex flex-col justify-between transition-colors"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-semibold text-[#566353]">Expiring ≤30d</span>
            <Clock className="w-4 h-4 text-[#C48B28]" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#9A6516]">
              {stats.expiringSoonCount}
            </span>
            <span className="text-xs text-[#566353]">items</span>
          </div>
          <p className="text-xs text-[#9A6516] font-medium mt-2 m-0 truncate w-full">
            {stats.expiringThisWeekCount > 0
              ? `${stats.expiringThisWeekCount} this week`
              : 'Tap to inspect'}
          </p>
        </button>

        {/* 4. Expired */}
        <button
          type="button"
          onClick={() => onFilterUrgency('expired')}
          className="text-left bg-[#FFFDF8] hover:bg-[#FDF5F4] rounded-2xl p-4 border border-[#DDD4C0] flex flex-col justify-between transition-colors"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-semibold text-[#566353]">Expired</span>
            <AlertTriangle
              className={`w-4 h-4 ${
                stats.expiredCount > 0 ? 'text-[#B8423F]' : 'text-[#7B8576]'
              }`}
            />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span
              className={`text-2xl sm:text-3xl font-extrabold ${
                stats.expiredCount > 0 ? 'text-[#A83835]' : 'text-[#566353]'
              }`}
            >
              {stats.expiredCount}
            </span>
            <span className="text-xs text-[#566353]">items</span>
          </div>
          <p
            className={`text-xs font-medium mt-2 m-0 ${
              stats.expiredCount > 0 ? 'text-[#A83835]' : 'text-[#4E8C44]'
            }`}
          >
            {stats.expiredCount > 0 ? 'Needs rotation' : 'All fresh'}
          </p>
        </button>
      </div>

      {/* Flat Inventory Breakdown Strip */}
      <div className="bg-[#FFFDF8] rounded-2xl p-4 border border-[#DDD4C0] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EDE6D6] flex items-center justify-center text-[#4E8C44]">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#1F2D1E] m-0">
              {stats.totalItems} Pantry Entries
            </p>
            <p className="text-xs text-[#566353] m-0">
              {stats.totalUnits} total units stored • {stats.goodCount} healthy
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onFilterUrgency('all')}
          className="px-3 py-1.5 rounded-xl bg-[#4E8C44] hover:bg-[#407737] text-white text-xs font-semibold transition-colors shrink-0"
        >
          Open List
        </button>
      </div>
    </div>
  );
};
