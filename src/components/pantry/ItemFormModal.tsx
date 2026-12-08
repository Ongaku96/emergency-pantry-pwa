import React, { useState, useEffect } from 'react';
import { X, Calendar, Plus, Check } from 'lucide-react';
import { PANTRY_CATEGORIES, COMMON_UNITS, type PantryItem, type PantryCategory, type UnitType } from '../../types/pantry';
import { formatExpirationDisplay, getDateOffsetFormatted } from '../../lib/dateUtils';

interface ItemFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (itemData: Omit<PantryItem, 'id' | 'user_id'>) => Promise<void>;
  itemToEdit?: PantryItem | null;
}

export const ItemFormModal: React.FC<ItemFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  itemToEdit,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PantryCategory>('Canned Goods');
  const [quantity, setQuantity] = useState<number>(1);
  const [unit, setUnit] = useState<string>('cans');
  const [expirationDate, setExpirationDate] = useState<string>(getDateOffsetFormatted(12));
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (itemToEdit) {
      setName(itemToEdit.name);
      setCategory(itemToEdit.category);
      setQuantity(itemToEdit.quantity);
      setUnit(itemToEdit.unit);
      setExpirationDate(itemToEdit.expiration_date);
      setNotes(itemToEdit.notes || '');
    } else {
      setName('');
      setCategory('Canned Goods');
      setQuantity(1);
      setUnit('cans');
      setExpirationDate(getDateOffsetFormatted(12));
      setNotes('');
    }
    setError(null);
  }, [itemToEdit, isOpen]);

  if (!isOpen) return null;

  const expInfo = expirationDate ? formatExpirationDisplay(expirationDate) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Item name is required');
      return;
    }
    if (quantity <= 0) {
      setError('Quantity must be greater than zero');
      return;
    }
    if (!expirationDate) {
      setError('Expiration date is required');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSave({
        name: name.trim(),
        category,
        quantity: Number(quantity),
        unit,
        expiration_date: expirationDate,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save item');
    } finally {
      setIsSubmitting(false);
    }
  };

  const applyPresetDate = (months: number, years: number = 0) => {
    setExpirationDate(getDateOffsetFormatted(months, years));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#1F2D1E]/40 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FFFDF8] border border-[#DDD4C0] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#EDE6D6]">
          <div>
            <h2 className="text-lg font-bold text-[#1F2D1E] m-0">
              {itemToEdit ? 'Item Details' : 'Add Supply'}
            </h2>
            <p className="text-xs text-[#566353] mt-0.5 m-0">
              {itemToEdit
                ? 'Inspect and update pantry item details'
                : 'Log food, water, or emergency supplies'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {itemToEdit && expInfo && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${expInfo.colorClasses.bg} ${expInfo.colorClasses.border}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${expInfo.colorClasses.dot}`} />
                <span>{expInfo.badgeText}</span>
              </span>
            )}
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 rounded-xl text-[#566353] hover:text-[#1F2D1E] hover:bg-[#EDE6D6] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-3 p-2.5 rounded-xl bg-[#F9E4E2] border border-[#E6BEBC] text-[#A83835] text-xs font-medium">
            {error}
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Item Name */}
          <div>
            <label className="block text-xs font-semibold text-[#566353] mb-1.5">
              Item Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Canned Pinto Beans, Bottled Water 1L"
              className="w-full px-3.5 py-2.5 bg-[#F6F2E9] border border-[#DDD4C0] rounded-xl text-sm text-[#1F2D1E] placeholder-[#7B8576] focus:outline-none focus:border-[#4E8C44]"
            />
          </div>

          {/* Category & Unit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#566353] mb-1.5">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => {
                  const newCat = e.target.value as PantryCategory;
                  setCategory(newCat);
                  if (newCat === 'Water & Drinks') setUnit('bottles');
                  else if (newCat === 'Canned Goods') setUnit('cans');
                  else if (newCat === 'Grains & Pasta') setUnit('kg');
                  else if (newCat === 'Freeze-Dried & MREs') setUnit('pouches');
                }}
                className="w-full px-3.5 py-2.5 bg-[#F6F2E9] border border-[#DDD4C0] rounded-xl text-sm text-[#1F2D1E] focus:outline-none focus:border-[#4E8C44]"
              >
                {PANTRY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#566353] mb-1.5">
                Packaging / Unit *
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as UnitType)}
                className="w-full px-3.5 py-2.5 bg-[#F6F2E9] border border-[#DDD4C0] rounded-xl text-sm text-[#1F2D1E] focus:outline-none focus:border-[#4E8C44]"
              >
                {COMMON_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-xs font-semibold text-[#566353] mb-1.5">
              Quantity *
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="any"
                min="0.1"
                required
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                className="flex-1 px-3.5 py-2.5 bg-[#F6F2E9] border border-[#DDD4C0] rounded-xl text-sm text-[#1F2D1E] focus:outline-none focus:border-[#4E8C44]"
              />
              <div className="flex items-center gap-1">
                {[1, 5, 12].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQuantity((prev) => Math.max(1, prev + n))}
                    className="px-2.5 py-2.5 rounded-xl bg-[#EDE6D6] hover:bg-[#E3DAC6] text-xs font-semibold text-[#1F2D1E] transition-colors"
                  >
                    +{n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Expiration Date & Presets */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#566353] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#4E8C44]" />
                Expiration Date *
              </label>
              <span className="text-[11px] text-[#7B8576]">Shelf-life presets</span>
            </div>

            <input
              type="date"
              required
              value={expirationDate}
              onChange={(e) => setExpirationDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F6F2E9] border border-[#DDD4C0] rounded-xl text-sm text-[#1F2D1E] focus:outline-none focus:border-[#4E8C44]"
            />

            <div className="grid grid-cols-5 gap-1.5 mt-2">
              {[
                { label: '+6 Mo', m: 6, y: 0 },
                { label: '+1 Yr', m: 0, y: 1 },
                { label: '+2 Yrs', m: 0, y: 2 },
                { label: '+5 Yrs', m: 0, y: 5 },
                { label: '+25 Yrs', m: 0, y: 25 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPresetDate(preset.m, preset.y)}
                  className="py-1.5 px-1 rounded-lg bg-[#EDE6D6] hover:bg-[#E3F0DD] hover:text-[#2F5E28] text-[11px] font-semibold text-[#566353] transition-colors text-center"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Description / Notes */}
          <div>
            <label className="block text-xs font-semibold text-[#566353] mb-1.5">
              Description & Storage Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Basement Shelf #3, Bug Out Bag"
              className="w-full px-3.5 py-2.5 bg-[#F6F2E9] border border-[#DDD4C0] rounded-xl text-sm text-[#1F2D1E] placeholder-[#7B8576] focus:outline-none focus:border-[#4E8C44] resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#EDE6D6]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl bg-[#EDE6D6] hover:bg-[#E3DAC6] text-sm font-semibold text-[#566353] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#4E8C44] hover:bg-[#407737] text-white font-semibold text-sm disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? (
                'Saving...'
              ) : itemToEdit ? (
                <>
                  <Check className="w-4 h-4" /> Save Changes
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" /> Add Item
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
