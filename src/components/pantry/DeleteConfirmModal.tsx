import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import type { PantryItem } from '../../types/pantry';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  item: PantryItem | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  item,
  onClose,
  onConfirm,
}) => {
  const [isDeleting, setIsDeleting] = React.useState(false);

  if (!isOpen || !item) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2D1E]/40"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#FFFDF8] border border-[#DDD4C0] rounded-3xl p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-xl text-[#566353] hover:text-[#1F2D1E] hover:bg-[#EDE6D6] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#F9E4E2] flex items-center justify-center text-[#A83835]">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1F2D1E] m-0">Remove Item?</h2>
            <p className="text-xs text-[#566353] m-0">This item will be removed from your pantry</p>
          </div>
        </div>

        <div className="bg-[#F6F2E9] p-3 rounded-xl border border-[#DDD4C0] mb-5 text-sm">
          <p className="font-semibold text-[#1F2D1E] truncate m-0">{item.name}</p>
          <p className="text-xs text-[#566353] mt-0.5 m-0">
            {item.quantity} {item.unit} • {item.category}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 rounded-xl bg-[#EDE6D6] hover:bg-[#E3DAC6] text-xs font-semibold text-[#566353] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B8423F] hover:bg-[#9E3532] text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {isDeleting ? 'Removing...' : 'Remove'}
          </button>
        </div>
      </div>
    </div>
  );
};
