import { useState, useMemo } from 'react';
import { AuthProvider } from './context/AuthContext';
import { usePantry } from './hooks/usePantry';
import { usePWA } from './hooks/usePWA';
import { Header } from './components/common/Header';
import { SurvivalStats } from './components/dashboard/SurvivalStats';
import { PantryToolbar } from './components/pantry/PantryToolbar';
import { PantryItemCard } from './components/pantry/PantryItemCard';
import { ItemFormModal } from './components/pantry/ItemFormModal';
import { DeleteConfirmModal } from './components/pantry/DeleteConfirmModal';
import { NotificationsDrawer } from './components/notifications/NotificationsDrawer';
import { AuthModal } from './components/auth/AuthModal';
import { SettingsModal } from './components/settings/SettingsModal';
import { IosInstallModal } from './components/pwa/IosInstallModal';
import { OfflineBanner } from './components/pwa/OfflineBanner';
import type { PantryItem, PantryCategory } from './types/pantry';
import { getDaysRemaining } from './lib/dateUtils';
import { Plus, PackageOpen, List, LayoutDashboard } from 'lucide-react';

type ActiveView = 'items' | 'dashboard';

function PantryMain() {
  const {
    items,
    loading,
    syncState,
    addItem,
    updateItem,
    deleteItem,
    adjustQuantity,
    setItemQuantity,
    syncNow,
    stats,
  } = usePantry();

  const {
    isInstallable,
    isOnline,
    showIosInstallGuide,
    setShowIosInstallGuide,
    promptInstall,
  } = usePWA();

  // Separated view state: Pantry list vs Dashboard
  const [activeView, setActiveView] = useState<ActiveView>('items');

  // Search, filter, and sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PantryCategory | 'All'>('All');
  const [selectedUrgency, setSelectedUrgency] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('expiration-asc');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<PantryItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<PantryItem | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Filter and sort items
  const filteredAndSortedItems = useMemo(() => {
    return items
      .filter((item) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesName = item.name.toLowerCase().includes(q);
          const matchesCat = item.category.toLowerCase().includes(q);
          const matchesNotes = item.notes?.toLowerCase().includes(q) || false;
          if (!matchesName && !matchesCat && !matchesNotes) return false;
        }

        if (selectedCategory !== 'All' && item.category !== selectedCategory) {
          return false;
        }

        if (selectedUrgency !== 'all') {
          const days = getDaysRemaining(item.expiration_date);
          if (selectedUrgency === 'expired' && days >= 0) return false;
          if (selectedUrgency === 'warning' && (days < 0 || days > 30)) return false;
          if (selectedUrgency === 'good' && days <= 30) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'expiration-asc') {
          return new Date(a.expiration_date).getTime() - new Date(b.expiration_date).getTime();
        }
        if (sortBy === 'expiration-desc') {
          return new Date(b.expiration_date).getTime() - new Date(a.expiration_date).getTime();
        }
        if (sortBy === 'name-asc') {
          return a.name.localeCompare(b.name);
        }
        if (sortBy === 'quantity-desc') {
          return b.quantity - a.quantity;
        }
        if (sortBy === 'category-asc') {
          return a.category.localeCompare(b.category);
        }
        return 0;
      });
  }, [items, searchQuery, selectedCategory, selectedUrgency, sortBy]);

  const handleEditClick = (item: PantryItem) => {
    setItemToEdit(item);
    setIsFormOpen(true);
  };

  const handleSaveItem = async (itemData: Omit<PantryItem, 'id' | 'user_id'>) => {
    if (itemToEdit) {
      await updateItem({
        ...itemToEdit,
        ...itemData,
      });
      setItemToEdit(null);
    } else {
      await addItem(itemData);
    }
  };

  const handleOpenAddModal = () => {
    setItemToEdit(null);
    setIsFormOpen(true);
  };

  const handleDashboardUrgencySelect = (urgency: string) => {
    setSelectedUrgency(urgency);
    setActiveView('items');
  };

  return (
    <div className="min-h-screen bg-[#F6F2E9] text-[#1F2D1E] flex flex-col selection:bg-[#4E8C44] selection:text-white">
      <OfflineBanner isOnline={isOnline} pendingCount={syncState.pendingCount} />

      <Header
        syncState={syncState}
        onSync={syncNow}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onInstall={promptInstall}
        isInstallable={isInstallable}
        alertCount={stats.expiredCount + stats.expiringSoonCount}
      />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-4 pb-24 sm:pb-10">
        {/* Desktop / Tablet Segmented View Switcher */}
        <div className="hidden sm:grid grid-cols-2 gap-1 p-1 bg-[#EDE6D6] rounded-xl mb-4">
          <button
            type="button"
            onClick={() => setActiveView('items')}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeView === 'items'
                ? 'bg-[#FFFDF8] text-[#1F2D1E]'
                : 'text-[#566353] hover:text-[#1F2D1E]'
            }`}
          >
            <List className="w-4 h-4 text-[#4E8C44]" />
            <span>Pantry Items ({items.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeView === 'dashboard'
                ? 'bg-[#FFFDF8] text-[#1F2D1E]'
                : 'text-[#566353] hover:text-[#1F2D1E]'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 text-[#4E8C44]" />
            <span>Dashboard</span>
          </button>
        </div>

        {activeView === 'dashboard' ? (
          <SurvivalStats
            stats={stats}
            onFilterUrgency={handleDashboardUrgencySelect}
            onOpenPantryList={() => setActiveView('items')}
          />
        ) : (
          <>
            <PantryToolbar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              selectedUrgency={selectedUrgency}
              onUrgencyChange={setSelectedUrgency}
              sortBy={sortBy}
              onSortChange={setSortBy}
              onAddItem={handleOpenAddModal}
            />

            {/* Mobile-first Vertical List */}
            {loading ? (
              <div className="py-16 text-center text-[#566353]">
                <div className="w-7 h-7 border-2 border-[#4E8C44] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-xs font-medium">Loading pantry...</p>
              </div>
            ) : filteredAndSortedItems.length === 0 ? (
              <div className="py-14 px-4 text-center bg-[#FFFDF8] rounded-2xl border border-[#DDD4C0] my-2">
                <PackageOpen className="w-10 h-10 text-[#7B8576] mx-auto mb-3 stroke-[1.5]" />
                <h3 className="text-sm font-bold text-[#1F2D1E] mb-1">No pantry items found</h3>
                <p className="text-xs text-[#566353] max-w-xs mx-auto mb-4">
                  {searchQuery || selectedCategory !== 'All' || selectedUrgency !== 'all'
                    ? 'Try clearing your search or category filter.'
                    : 'Start adding supplies to track quantities and expiration dates.'}
                </p>
                <button
                  onClick={handleOpenAddModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4E8C44] hover:bg-[#407737] text-white font-semibold text-xs transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add Item
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {filteredAndSortedItems.map((item) => (
                  <PantryItemCard
                    key={item.id}
                    item={item}
                    onEdit={handleEditClick}
                    onDelete={(it) => setItemToDelete(it)}
                    onAdjustQuantity={adjustQuantity}
                    onSetQuantity={setItemQuantity}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Mobile-First Bottom Navigation Bar */}
      <nav
        aria-label="Primary Navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFDF8] border-t border-[#DDD4C0] px-4 py-2 pb-safe"
      >
        <div className="flex items-center justify-between gap-2 max-w-md mx-auto">
          <button
            type="button"
            onClick={() => setActiveView('items')}
            className={`flex-1 flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
              activeView === 'items'
                ? 'bg-[#E3F0DD] text-[#2F5E28]'
                : 'text-[#566353]'
            }`}
          >
            <List className="w-4 h-4" />
            <span>Pantry</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className={`flex-1 flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
              activeView === 'dashboard'
                ? 'bg-[#E3F0DD] text-[#2F5E28]'
                : 'text-[#566353]'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex-1 flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl bg-[#4E8C44] active:bg-[#407737] text-white text-[11px] font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>
      </nav>

      {/* Modals & Drawers */}
      <ItemFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setItemToEdit(null);
        }}
        onSave={handleSaveItem}
        itemToEdit={itemToEdit}
      />

      <DeleteConfirmModal
        isOpen={Boolean(itemToDelete)}
        item={itemToDelete}
        onClose={() => setItemToDelete(null)}
        onConfirm={async () => {
          if (itemToDelete) {
            await deleteItem(itemToDelete);
            setItemToDelete(null);
          }
        }}
      />

      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        items={items}
        onSelectItem={(item) => handleEditClick(item)}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onResetData={() => window.location.reload()}
      />

      <IosInstallModal
        isOpen={showIosInstallGuide}
        onClose={() => setShowIosInstallGuide(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PantryMain />
    </AuthProvider>
  );
}
