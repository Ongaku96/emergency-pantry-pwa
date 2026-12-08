import React from 'react';
import { X, Share, PlusSquare, Smartphone } from 'lucide-react';

interface IosInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IosInstallModal: React.FC<IosInstallModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 bg-[#1F2D1E]/40"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFFDF8] border border-[#DDD4C0] rounded-3xl p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close guide"
          className="absolute top-4 right-4 p-1.5 rounded-xl text-[#566353] hover:text-[#1F2D1E] hover:bg-[#EDE6D6] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#E3F0DD] flex items-center justify-center text-[#4E8C44]">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1F2D1E] m-0">Install on iPhone / iPad</h2>
            <p className="text-xs text-[#566353] m-0">Offline & Push support</p>
          </div>
        </div>

        <div className="space-y-3 mb-5 text-xs text-[#566353]">
          <div className="flex items-start gap-3 p-3 bg-[#F6F2E9] rounded-xl border border-[#DDD4C0]">
            <span className="w-6 h-6 rounded-full bg-[#E3F0DD] flex items-center justify-center font-bold text-[#2F5E28] text-xs shrink-0">
              1
            </span>
            <div>
              <p className="font-semibold text-[#1F2D1E] m-0">Tap the Safari Share button</p>
              <p className="mt-0.5 m-0 flex items-center gap-1.5">
                Located at the bottom of Safari: <Share className="w-3.5 h-3.5 text-[#4E8C44] inline" />
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-[#F6F2E9] rounded-xl border border-[#DDD4C0]">
            <span className="w-6 h-6 rounded-full bg-[#E3F0DD] flex items-center justify-center font-bold text-[#2F5E28] text-xs shrink-0">
              2
            </span>
            <div>
              <p className="font-semibold text-[#1F2D1E] m-0">Select "Add to Home Screen"</p>
              <p className="mt-0.5 m-0 flex items-center gap-1.5">
                Scroll down and tap <PlusSquare className="w-3.5 h-3.5 text-[#4E8C44] inline" />
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-[#F6F2E9] rounded-xl border border-[#DDD4C0]">
            <span className="w-6 h-6 rounded-full bg-[#E3F0DD] flex items-center justify-center font-bold text-[#2F5E28] text-xs shrink-0">
              3
            </span>
            <div>
              <p className="font-semibold text-[#1F2D1E] m-0">Tap "Add" in top right</p>
              <p className="mt-0.5 m-0">Launch Sentinel Pantry from your home screen.</p>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[#4E8C44] hover:bg-[#407737] text-xs font-semibold text-white transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  );
};
