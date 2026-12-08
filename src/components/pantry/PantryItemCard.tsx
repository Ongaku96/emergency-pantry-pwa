import React, { useState } from 'react';
import {
  Edit2,
  Trash2,
  Plus,
  Minus,
  AlertTriangle,
  AlertCircle,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import type { ExpirationUrgency, PantryItem } from '../../types/pantry';
import { formatExpirationDisplay } from '../../lib/dateUtils';

interface PantryItemCardProps {
  item: PantryItem;
  onEdit: (item: PantryItem) => void;
  onDelete: (item: PantryItem) => void;
  onAdjustQuantity: (itemId: string, delta: number) => void;
  onSetQuantity: (itemId: string, quantity: number) => void;
}

const STATUS_VISUALS: Record<
  ExpirationUrgency,
  {
    cardBorder: string;
    iconBg: string;
    iconColor: string;
    label: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  expired: {
    cardBorder: 'border-[#E2B0AE] hover:border-[#B8423F]',
    iconBg: 'bg-[#F9E4E2]',
    iconColor: 'text-[#A83835]',
    label: 'Expired',
    Icon: AlertTriangle,
  },
  critical: {
    cardBorder: 'border-[#E8BA9F] hover:border-[#C25E2E]',
    iconBg: 'bg-[#FBE8DF]',
    iconColor: 'text-[#B35022]',
    label: 'Expiring within 7 days',
    Icon: AlertCircle,
  },
  warning: {
    cardBorder: 'border-[#E1C890] hover:border-[#C48B28]',
    iconBg: 'bg-[#F8EED6]',
    iconColor: 'text-[#9A6516]',
    label: 'Expiring within 30 days',
    Icon: Clock,
  },
  good: {
    cardBorder: 'border-[#B8D8AE] hover:border-[#4E8C44]',
    iconBg: 'bg-[#E3F0DD]',
    iconColor: 'text-[#2F5E28]',
    label: 'Fresh',
    Icon: CheckCircle2,
  },
};

export const PantryItemCard: React.FC<PantryItemCardProps> = ({
  item,
  onEdit,
  onDelete,
  onAdjustQuantity,
  onSetQuantity,
}) => {
  const [draftQty, setDraftQty] = useState<string | null>(null);

  const expInfo = formatExpirationDisplay(item.expiration_date);
  const status = STATUS_VISUALS[expInfo.urgency];
  const StatusIcon = status.Icon;

  const commitQuantity = () => {
    if (draftQty !== null) {
      const parsed = parseFloat(draftQty);
      if (Number.isFinite(parsed) && parsed > 0) {
        onSetQuantity(item.id, parsed);
      }
      setDraftQty(null);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onEdit(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEdit(item);
        }
      }}
      className={`w-full text-left bg-[#FFFDF8] hover:bg-[#FAF6EC] border rounded-2xl p-4 transition-colors cursor-pointer ${status.cardBorder}`}
    >
      {/* Status Icon + Title & Subtitle */}
      <div className="flex items-start gap-3">
        <div
          title={`${status.label} (${expInfo.badgeText})`}
          aria-label={`${status.label}: ${expInfo.badgeText}`}
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${status.iconBg} ${status.iconColor}`}
        >
          <StatusIcon className="w-4.5 h-4.5" />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] sm:text-base font-semibold text-[#1F2D1E] leading-snug break-words m-0">
            {item.name}
          </h2>
          {item.notes && (
            <p className="text-xs sm:text-sm text-[#566353] mt-1 line-clamp-2 leading-relaxed m-0">
              {item.notes}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Row: Quantity & Action Section */}
      <div
        className="mt-3 pt-3 border-t border-[#EDE6D6] flex flex-wrap items-center justify-between gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Quantity at the bottom */}
        <div className="inline-flex items-baseline gap-1 px-2.5 py-1 rounded-lg bg-[#EDE6D6] text-[#1F2D1E]">
          <span className="text-sm font-bold">{item.quantity}</span>
          <span className="text-xs font-medium text-[#566353]">{item.unit}</span>
        </div>

        {/* Action Section: Fast Quantity Input + Edit & Remove CTAs */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Fast Quantity Input */}
          <div className="flex items-center bg-[#F6F2E9] border border-[#DDD4C0] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => onAdjustQuantity(item.id, -1)}
              title="Decrease quantity"
              aria-label={`Decrease ${item.name} quantity`}
              className="w-7 h-7 flex items-center justify-center rounded-md text-[#566353] hover:text-[#1F2D1E] hover:bg-[#EDE6D6] transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <input
              type="number"
              step="any"
              min="0.1"
              value={draftQty ?? String(item.quantity)}
              onFocus={() => setDraftQty(String(item.quantity))}
              onChange={(e) => setDraftQty(e.target.value)}
              onBlur={commitQuantity}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                } else if (e.key === 'Escape') {
                  setDraftQty(null);
                  e.currentTarget.blur();
                }
              }}
              aria-label={`Quantity for ${item.name}`}
              className="w-12 text-center bg-transparent text-xs font-bold text-[#1F2D1E] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => onAdjustQuantity(item.id, 1)}
              title="Increase quantity"
              aria-label={`Increase ${item.name} quantity`}
              className="w-7 h-7 flex items-center justify-center rounded-md text-[#566353] hover:text-[#1F2D1E] hover:bg-[#EDE6D6] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Edit CTA */}
          <button
            type="button"
            onClick={() => onEdit(item)}
            aria-label={`Edit ${item.name}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EDE6D6] hover:bg-[#E3DAC6] text-[#1F2D1E] text-xs font-semibold transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5 text-[#4E8C44]" />
            <span>Edit</span>
          </button>

          {/* Remove CTA */}
          <button
            type="button"
            onClick={() => onDelete(item)}
            aria-label={`Remove ${item.name}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F9E4E2] hover:bg-[#F3D1CE] text-[#A83835] text-xs font-semibold transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove</span>
          </button>
        </div>
      </div>
    </div>
  );
};
