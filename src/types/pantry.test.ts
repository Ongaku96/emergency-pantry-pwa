import { describe, it, expect } from 'vitest';
import { PANTRY_CATEGORIES, COMMON_UNITS, type PantryCategory, type UnitType } from '../types/pantry';

describe('Pantry Model and Categories', () => {
  it('contains all essential emergency pantry categories', () => {
    const expectedCategories: PantryCategory[] = [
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

    expectedCategories.forEach((cat) => {
      expect(PANTRY_CATEGORIES).toContain(cat);
    });
  });

  it('contains expected packaging units', () => {
    const expectedUnits: UnitType[] = [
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

    expectedUnits.forEach((unit) => {
      expect(COMMON_UNITS).toContain(unit);
    });
  });
});
