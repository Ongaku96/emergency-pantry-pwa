import React from 'react';
import { Search, X, Plus, ArrowUpDown } from 'lucide-react';
import { PANTRY_CATEGORIES, type PantryCategory } from '../../types/pantry';

interface PantryToolbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: PantryCategory | 'All';
  onCategoryChange: (cat: PantryCategory | 'All') => void;
  selectedUrgency: string;
  onUrgencyChange: (urgency: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  onAddItem: () => void;
}

export const PantryToolbar: React.FC<PantryToolbarProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedUrgency,
  onUrgencyChange,
  sortBy,
  onSortChange,
  onAddItem,
}) => {
  return (
    <div className="space-y-2.5 mb-4">
      {/* Search, Sort and Desktop Add */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7B8576]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search pantry..."
            className="w-full pl-9 pr-8 py-2.5 bg-[#FFFDF8] border border-[#DDD4C0] rounded-xl text-sm text-[#1F2D1E] placeholder-[#7B8576] focus:outline-none focus:border-[#4E8C44] transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7B8576] hover:text-[#1F2D1E]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Flat Sort Select */}
        <div className="relative shrink-0">
          <div className="flex items-center gap-1 px-2.5 py-2.5 bg-[#FFFDF8] border border-[#DDD4C0] rounded-xl text-xs font-medium text-[#566353]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#7B8576]" />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              aria-label="Sort items"
              className="bg-transparent text-[#1F2D1E] text-xs font-medium focus:outline-none cursor-pointer"
            >
              <option value="expiration-asc">Soonest Exp.</option>
              <option value="expiration-desc">Furthest Exp.</option>
              <option value="name-asc">Name (A-Z)</option>
              <option value="quantity-desc">Highest Qty</option>
              <option value="category-asc">Category</option>
            </select>
          </div>
        </div>

        {/* Add Item CTA (Desktop/Tablet; mobile uses bottom bar) */}
        <button
          onClick={onAddItem}
          className="hidden sm:inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#4E8C44] hover:bg-[#407737] text-white font-semibold text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Item</span>
        </button>
      </div>

      {/* Minimal Horizontal Filter Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-xs">
        {selectedUrgency !== 'all' && (
          <button
            onClick={() => onUrgencyChange('all')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold whitespace-nowrap bg-[#F8EED6] text-[#9A6516] transition-colors shrink-0"
          >
            <span>
              {selectedUrgency === 'warning'
                ? 'Expiring ≤30d'
                : selectedUrgency === 'expired'
                ? 'Expired'
                : 'Healthy'}
            </span>
            <X className="w-3 h-3" />
          </button>
        )}

        <button
          onClick={() => onCategoryChange('All')}
          className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors shrink-0 ${
            selectedCategory === 'All'
              ? 'bg-[#4E8C44] text-white'
              : 'bg-[#EDE6D6] text-[#566353] hover:bg-[#E3DAC6] hover:text-[#1F2D1E]'
          }`}
        >
          All
        </button>

        {PANTRY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => onCategoryChange(cat)}
            className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors shrink-0 ${
              selectedCategory === cat
                ? 'bg-[#4E8C44] text-white'
                : 'bg-[#EDE6D6] text-[#566353] hover:bg-[#E3DAC6] hover:text-[#1F2D1E]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>
  );
};
