import React, { useState } from 'react';
import {
  X,
  Database,
  Key,
  Save,
  Trash2,
  Users,
  Check,
} from 'lucide-react';
import { supabaseUrl, supabaseAnonKey, updateSupabaseConfig, isSupabaseConfigured } from '../../lib/supabase';
import { resetLocalDatabase } from '../../lib/db';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onResetData }) => {
  const [url, setUrl] = useState(supabaseUrl || '');
  const [anonKey, setAnonKey] = useState(supabaseAnonKey || '');
  const [householdSize, setHouseholdSize] = useState<number>(() => {
    return parseInt(localStorage.getItem('sentinel_household_size') || '2', 10);
  });
  const [savedMessage, setSavedMessage] = useState(false);

  if (!isOpen) return null;

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateSupabaseConfig(url, anonKey);
    localStorage.setItem('sentinel_household_size', householdSize.toString());
    setSavedMessage(true);
    setTimeout(() => {
      setSavedMessage(false);
      onClose();
    }, 1200);
  };

  const handleClearDatabase = async () => {
    if (confirm('Clear local IndexedDB pantry database and reload sample items?')) {
      await resetLocalDatabase();
      onResetData();
      onClose();
    }
  };

  const isConfigured = isSupabaseConfigured();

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
        <div className="flex items-center justify-between pb-4 border-b border-[#EDE6D6]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E3F0DD] flex items-center justify-center text-[#4E8C44]">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1F2D1E] m-0">Settings</h2>
              <p className="text-xs text-[#566353] m-0">Sync & household configuration</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-xl text-[#566353] hover:text-[#1F2D1E] hover:bg-[#EDE6D6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {savedMessage && (
          <div className="mt-3 p-2.5 rounded-xl bg-[#E3F0DD] border border-[#B8D8AE] text-[#2F5E28] text-xs flex items-center gap-2 font-medium">
            <Check className="w-4 h-4" /> Settings saved!
          </div>
        )}

        <form onSubmit={handleSaveConfig} className="mt-4 space-y-4">
          {/* Supabase Connection */}
          <div className="p-3.5 bg-[#F6F2E9] rounded-2xl border border-[#DDD4C0] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1F2D1E] flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#4E8C44]" />
                Supabase Backend
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  isConfigured
                    ? 'bg-[#E3F0DD] text-[#2F5E28]'
                    : 'bg-[#F8EED6] text-[#9A6516]'
                }`}
              >
                {isConfigured ? 'Connected' : 'Local Mode'}
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#566353] mb-1">
                Project URL
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://your-project.supabase.co"
                className="w-full px-3 py-2 bg-[#FFFDF8] border border-[#DDD4C0] rounded-xl text-xs text-[#1F2D1E] placeholder-[#7B8576] focus:outline-none focus:border-[#4E8C44]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#566353] mb-1">
                Anon Public Key
              </label>
              <div className="relative">
                <Key className="w-3.5 h-3.5 text-[#7B8576] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={anonKey}
                  onChange={(e) => setAnonKey(e.target.value)}
                  placeholder="eyJhbGciOi..."
                  className="w-full pl-8 pr-3 py-2 bg-[#FFFDF8] border border-[#DDD4C0] rounded-xl text-xs text-[#1F2D1E] placeholder-[#7B8576] focus:outline-none focus:border-[#4E8C44]"
                />
              </div>
            </div>
          </div>

          {/* Household Size */}
          <div className="p-3.5 bg-[#F6F2E9] rounded-2xl border border-[#DDD4C0]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-[#1F2D1E] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#4E8C44]" />
                Household Size
              </span>
              <span className="text-xs text-[#566353] font-medium">{householdSize} people</span>
            </div>
            <p className="text-[11px] text-[#566353] mb-3 m-0">
              Used for water reserve day estimates (3.8L per person/day).
            </p>
            <div className="flex items-center gap-2">
              {[1, 2, 4, 6].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setHouseholdSize(num)}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    householdSize === num
                      ? 'bg-[#4E8C44] text-white'
                      : 'bg-[#FFFDF8] border border-[#DDD4C0] text-[#566353] hover:text-[#1F2D1E]'
                  }`}
                >
                  {num} {num === 1 ? 'person' : 'people'}
                </button>
              ))}
            </div>
          </div>

          {/* Save & Reset Actions */}
          <div className="pt-2 flex items-center justify-between gap-2 border-t border-[#EDE6D6]">
            <button
              type="button"
              onClick={handleClearDatabase}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F9E4E2] hover:bg-[#F3D1CE] text-xs font-semibold text-[#A83835] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Data
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4E8C44] hover:bg-[#407737] text-white font-semibold text-xs transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
