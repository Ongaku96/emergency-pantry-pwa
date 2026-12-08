import { describe, it, expect } from 'vitest';
import {
  getDaysRemaining,
  getExpirationUrgency,
  formatExpirationDisplay,
  getDateOffsetFormatted,
} from './dateUtils';

describe('dateUtils', () => {
  it('calculates days remaining accurately', () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const todayStr = `${yyyy}-${mm}-${dd}`;

    expect(getDaysRemaining(todayStr)).toBe(0);

    // 10 days in the future
    const future = new Date(today);
    future.setDate(today.getDate() + 10);
    const futureStr = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, '0')}-${String(future.getDate()).padStart(2, '0')}`;
    expect(getDaysRemaining(futureStr)).toBe(10);

    // 5 days in the past
    const past = new Date(today);
    past.setDate(today.getDate() - 5);
    const pastStr = `${past.getFullYear()}-${String(past.getMonth() + 1).padStart(2, '0')}-${String(past.getDate()).padStart(2, '0')}`;
    expect(getDaysRemaining(pastStr)).toBe(-5);
  });

  it('classifies expiration urgency correctly', () => {
    expect(getExpirationUrgency(-1)).toBe('expired');
    expect(getExpirationUrgency(-50)).toBe('expired');
    expect(getExpirationUrgency(0)).toBe('critical');
    expect(getExpirationUrgency(5)).toBe('critical');
    expect(getExpirationUrgency(7)).toBe('critical');
    expect(getExpirationUrgency(8)).toBe('warning');
    expect(getExpirationUrgency(30)).toBe('warning');
    expect(getExpirationUrgency(31)).toBe('good');
    expect(getExpirationUrgency(365)).toBe('good');
  });

  it('formats expiration display with correct badge and styling', () => {
    const past = new Date();
    past.setDate(past.getDate() - 2);
    const pastStr = `${past.getFullYear()}-${String(past.getMonth() + 1).padStart(2, '0')}-${String(past.getDate()).padStart(2, '0')}`;

    const pastDisplay = formatExpirationDisplay(pastStr);
    expect(pastDisplay.urgency).toBe('expired');
    expect(pastDisplay.badgeText).toContain('Expired 2 days ago');

    const future = new Date();
    future.setDate(future.getDate() + 15);
    const futureStr = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, '0')}-${String(future.getDate()).padStart(2, '0')}`;

    const futureDisplay = formatExpirationDisplay(futureStr);
    expect(futureDisplay.urgency).toBe('warning');
    expect(futureDisplay.badgeText).toContain('15 days left');
  });

  it('generates offset date formatted as YYYY-MM-DD', () => {
    const dateStr = getDateOffsetFormatted(12, 0);
    expect(dateStr).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
