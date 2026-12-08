import type { ExpirationUrgency } from '../types/pantry';

export function getDaysRemaining(expirationDateStr: string): number {
  if (!expirationDateStr) return 0;
  
  // Set to local midnight for consistent day-based calculation
  const target = new Date(expirationDateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffTime = target.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function getExpirationUrgency(daysRemaining: number): ExpirationUrgency {
  if (daysRemaining < 0) return 'expired';
  if (daysRemaining <= 7) return 'critical';
  if (daysRemaining <= 30) return 'warning';
  return 'good';
}

export function formatExpirationDisplay(expirationDateStr: string): {
  text: string;
  badgeText: string;
  daysRemaining: number;
  urgency: ExpirationUrgency;
  colorClasses: {
    bg: string;
    text: string;
    border: string;
    dot: string;
  };
} {
  const daysRemaining = getDaysRemaining(expirationDateStr);
  const urgency = getExpirationUrgency(daysRemaining);

  let badgeText = '';
  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    badgeText = overdue === 1 ? 'Expired yesterday' : `Expired ${overdue} days ago`;
  } else if (daysRemaining === 0) {
    badgeText = 'Expires today';
  } else if (daysRemaining === 1) {
    badgeText = 'Expires tomorrow';
  } else {
    badgeText = `${daysRemaining} days left`;
  }

  const colorMap: Record<ExpirationUrgency, { bg: string; text: string; border: string; dot: string }> = {
    expired: {
      bg: 'bg-[#F9E4E2] text-[#A83835]',
      text: 'text-[#A83835]',
      border: 'border-[#E6BEBC]',
      dot: 'bg-[#B8423F]',
    },
    critical: {
      bg: 'bg-[#FBE8DF] text-[#B35022]',
      text: 'text-[#B35022]',
      border: 'border-[#ECC6B5]',
      dot: 'bg-[#C25E2E]',
    },
    warning: {
      bg: 'bg-[#F8EED6] text-[#9A6516]',
      text: 'text-[#9A6516]',
      border: 'border-[#E4D1A5]',
      dot: 'bg-[#C48B28]',
    },
    good: {
      bg: 'bg-[#E3F0DD] text-[#2F5E28]',
      text: 'text-[#3F7A36]',
      border: 'border-[#B8D8AE]',
      dot: 'bg-[#4E8C44]',
    },
  };

  const formattedDate = new Date(expirationDateStr + 'T00:00:00').toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return {
    text: formattedDate,
    badgeText,
    daysRemaining,
    urgency,
    colorClasses: colorMap[urgency],
  };
}

export function getDateOffsetFormatted(months: number = 0, years: number = 0): string {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  date.setFullYear(date.getFullYear() + years);
  
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
