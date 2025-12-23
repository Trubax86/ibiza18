import { useState, useEffect, useRef } from 'react';
import { ShoppingCart, ChevronDown, Utensils, Wrench, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cartSyncService, CartGroup } from '../services/cartSyncService';
import { getFirebaseAuth } from '../config/firebase';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../context/ThemeContext';

interface CartDropdownProps {
  totalAmount: number;
  totalItems: number;
  onCartUpdate?: () => void;
}

export default function CartDropdown({ totalAmount, totalItems, onCartUpdate }: CartDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [cartGroups, setCartGroups] = useState<CartGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const auth = getFirebaseAuth();

  // Load cart groups when dropdown opens
  useEffect(() => {
    if (isOpen && auth.currentUser) {
      loadCartGroups();
    }
  }, [isOpen, auth.currentUser]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const loadCartGroups = async () => {
    if (!auth.currentUser) return;

    setLoading(true);
    try {
      const groups = await cartSyncService.getCartGroups(auth.currentUser.uid);
      setCartGroups(groups);
    } catch (error) {
      console.error('Error loading cart groups:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCartClick = (group: CartGroup) => {
    setIsOpen(false);
    
    if (group.type === 'restaurant') {
      navigate(`/app/restaurant/${group.id}?openCart=true`);
    } else {
      navigate(`/app/service/${group.id}?openCart=true`);
    }
  };

  const handleDeleteCart = async (e: React.MouseEvent, group: CartGroup) => {
    e.stopPropagation();
    
    if (!auth.currentUser) return;
    if (!confirm(t.common.confirmDelete || 'Vuoi rimuovere questo carrello?')) return;

    try {
      await cartSyncService.deleteCart(auth.currentUser.uid, group.id, group.type);
      await loadCartGroups();
      if (onCartUpdate) onCartUpdate();
    } catch (error) {
      console.error('Error deleting cart:', error);
    }
  };

  // If only one cart, navigate directly
  if (cartGroups.length === 1 && !isOpen) {
    return (
      <button
        onClick={() => handleCartClick(cartGroups[0])}
        className={`relative flex items-center space-x-2 px-4 py-2 rounded-full transition-colors ${
          isDark ? 'bg-amber-500 text-gray-900 hover:bg-amber-400' : 'bg-orange-600 text-white hover:bg-orange-700'
        }`}
      >
        <ShoppingCart className="w-5 h-5" />
        <span className="font-medium">€{totalAmount.toFixed(2)}</span>
        {totalItems > 0 && (
          <span className={`absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
            isDark ? 'bg-gray-900 text-amber-400' : 'bg-white text-orange-600'
          }`}>
            {totalItems}
          </span>
        )}
      </button>
    );
  }

  // Multiple carts - show dropdown
  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative flex items-center space-x-2 px-4 py-2 rounded-full transition-colors ${
          isDark ? 'bg-amber-500 text-gray-900 hover:bg-amber-400' : 'bg-orange-600 text-white hover:bg-orange-700'
        }`}
      >
        <ShoppingCart className="w-5 h-5" />
        <span className="font-medium">€{totalAmount.toFixed(2)}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        {totalItems > 0 && (
          <span className={`absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
            isDark ? 'bg-gray-900 text-amber-400' : 'bg-white text-orange-600'
          }`}>
            {totalItems}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className={`absolute right-0 mt-2 w-80 rounded-2xl shadow-2xl border z-50 ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}>
          {/* Header */}
          <div className={`p-4 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                I Tuoi Carrelli
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className={`p-1 rounded-lg transition-colors ${
                  isDark ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Cart Groups */}
          <div className="max-h-96 overflow-y-auto custom-scrollbar">
            {loading ? (
              <div className="p-8 text-center">
                <div className={`inline-block w-8 h-8 border-4 border-t-transparent rounded-full animate-spin ${
                  isDark ? 'border-amber-400' : 'border-orange-600'
                }`} />
              </div>
            ) : cartGroups.length === 0 ? (
              <div className="p-8 text-center">
                <ShoppingCart className={`w-12 h-12 mx-auto mb-3 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>
                  Carrello vuoto
                </p>
              </div>
            ) : (
              <div className="p-2">
                {cartGroups.map((group) => (
                  <button
                    key={`${group.type}_${group.id}`}
                    onClick={() => handleCartClick(group)}
                    className={`w-full p-4 rounded-xl mb-2 transition-all text-left ${
                      isDark 
                        ? 'hover:bg-gray-700 border border-gray-700' 
                        : 'hover:bg-gray-50 border border-gray-200'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3 flex-1">
                        {/* Icon */}
                        <div className={`p-2 rounded-lg ${
                          group.type === 'restaurant'
                            ? isDark ? 'bg-amber-500/20' : 'bg-orange-100'
                            : isDark ? 'bg-blue-500/20' : 'bg-blue-100'
                        }`}>
                          {group.type === 'restaurant' ? (
                            <Utensils className={`w-5 h-5 ${
                              isDark ? 'text-amber-400' : 'text-orange-600'
                            }`} />
                          ) : (
                            <Wrench className={`w-5 h-5 ${
                              isDark ? 'text-blue-400' : 'text-blue-600'
                            }`} />
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <h4 className={`font-semibold truncate ${
                            isDark ? 'text-white' : 'text-gray-900'
                          }`}>
                            {group.name}
                          </h4>
                          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {group.itemCount} {group.itemCount === 1 ? 'articolo' : 'articoli'}
                          </p>
                          <p className={`text-lg font-bold mt-1 ${
                            isDark ? 'text-amber-400' : 'text-orange-600'
                          }`}>
                            €{group.total.toFixed(2)}
                          </p>
                        </div>
                      </div>

                      {/* Delete Button */}
                      <button
                        onClick={(e) => handleDeleteCart(e, group)}
                        className={`p-2 rounded-lg transition-colors ml-2 ${
                          isDark 
                            ? 'hover:bg-red-500/20 text-red-400' 
                            : 'hover:bg-red-50 text-red-600'
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {cartGroups.length > 0 && (
            <div className={`p-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between">
                <span className={`font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  {t.common.total || 'Totale'}
                </span>
                <span className={`text-xl font-bold ${isDark ? 'text-amber-400' : 'text-orange-600'}`}>
                  €{totalAmount.toFixed(2)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Custom Scrollbar Styles */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: ${isDark ? '#4b5563' : '#d1d5db'};
          border-radius: 3px;
          transition: background 0.2s;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: ${isDark ? '#6b7280' : '#9ca3af'};
        }
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: ${isDark ? '#4b5563 transparent' : '#d1d5db transparent'};
        }
      `}</style>
    </div>
  );
}
