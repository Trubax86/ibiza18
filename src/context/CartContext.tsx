import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getFirebaseAuth } from '../config/firebase';
import { cartSyncService } from '../services/cartSyncService';

export interface ProductCustomization {
  ingredients: { name: string; removed: boolean; extra: boolean }[];
  notes: string;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  restaurantId: string;
  restaurantName: string;
  customization?: ProductCustomization;
}

// Service cart item for service providers
export interface ServiceCartItem {
  serviceId: string;
  serviceName: string;
  providerId: string;
  providerName: string;
  title: string;
  description?: string;
  price: number;
  priceType: 'hourly' | 'fixed' | 'starting_from';
  hours: number;
  image?: string;
  preferredDate?: string;
  preferredTime?: string;
  notes?: string;
}

export type CartType = 'restaurant' | 'service' | null;

interface CartContextType {
  // Restaurant cart
  items: CartItem[];
  restaurantId: string | null;
  restaurantName: string | null;
  addItem: (item: { id: string; name: string; price: number; image?: string; customization?: ProductCustomization }, restaurantId: string, restaurantName: string) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getItemCount: () => number;
  getItemQuantity: (itemId: string) => number;
  // Service cart
  serviceItems: ServiceCartItem[];
  providerId: string | null;
  providerName: string | null;
  cartType: CartType;
  addServiceItem: (item: ServiceCartItem) => void;
  removeServiceItem: (serviceId: string) => void;
  updateServiceHours: (serviceId: string, hours: number) => void;
  updateServiceDetails: (serviceId: string, details: Partial<ServiceCartItem>) => void;
  clearServiceCart: () => void;
  getServiceTotal: () => number;
  getServiceItemCount: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  // Restaurant cart state
  const [items, setItems] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('swoop_cart');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [restaurantId, setRestaurantId] = useState<string | null>(() => {
    const saved = localStorage.getItem('swoop_cart_restaurant');
    return saved || null;
  });
  
  const [restaurantName, setRestaurantName] = useState<string | null>(() => {
    const saved = localStorage.getItem('swoop_cart_restaurant_name');
    return saved || null;
  });

  // Service cart state
  const [serviceItems, setServiceItems] = useState<ServiceCartItem[]>(() => {
    const saved = localStorage.getItem('swoop_service_cart');
    return saved ? JSON.parse(saved) : [];
  });

  const [providerId, setProviderId] = useState<string | null>(() => {
    const saved = localStorage.getItem('swoop_service_provider');
    return saved || null;
  });

  const [providerName, setProviderName] = useState<string | null>(() => {
    const saved = localStorage.getItem('swoop_service_provider_name');
    return saved || null;
  });

  // Determine cart type based on what's in the cart
  const cartType: CartType = items.length > 0 ? 'restaurant' : serviceItems.length > 0 ? 'service' : null;

  // Load all carts from Firestore on mount
  useEffect(() => {
    const auth = getFirebaseAuth();
    const loadCartsFromFirestore = async () => {
      if (!auth.currentUser) return;

      try {
        const carts = await cartSyncService.getAllUserCarts(auth.currentUser.uid);
        
        // Load restaurant carts
        const restaurantCarts = carts.filter(c => c.type === 'restaurant');
        if (restaurantCarts.length > 0) {
          // Load the most recent restaurant cart
          const latestRestaurant = restaurantCarts.sort((a, b) => 
            b.updatedAt.getTime() - a.updatedAt.getTime()
          )[0];
          
          if (latestRestaurant.items.length > 0) {
            setItems(latestRestaurant.items);
            setRestaurantId(latestRestaurant.restaurantId!);
            setRestaurantName(latestRestaurant.restaurantName!);
          }
        }

        // Load service carts
        const serviceCarts = carts.filter(c => c.type === 'service');
        if (serviceCarts.length > 0) {
          // Load the most recent service cart
          const latestService = serviceCarts.sort((a, b) => 
            b.updatedAt.getTime() - a.updatedAt.getTime()
          )[0];
          
          if (latestService.serviceItems.length > 0) {
            setServiceItems(latestService.serviceItems);
            setProviderId(latestService.providerId!);
            setProviderName(latestService.providerName!);
          }
        }
      } catch (error) {
        console.error('Error loading carts from Firestore:', error);
      }
    };

    loadCartsFromFirestore();
  }, []);

  // Save restaurant cart to localStorage AND Firestore
  useEffect(() => {
    localStorage.setItem('swoop_cart', JSON.stringify(items));
    if (restaurantId) {
      localStorage.setItem('swoop_cart_restaurant', restaurantId);
    }
    if (restaurantName) {
      localStorage.setItem('swoop_cart_restaurant_name', restaurantName);
    }

    // Sync to Firestore
    const auth = getFirebaseAuth();
    if (auth.currentUser && restaurantId && restaurantName && items.length > 0) {
      cartSyncService.saveRestaurantCart(
        auth.currentUser.uid,
        restaurantId,
        restaurantName,
        items
      ).catch(error => console.error('Error syncing restaurant cart:', error));
    }
  }, [items, restaurantId, restaurantName]);

  // Save service cart to localStorage AND Firestore
  useEffect(() => {
    localStorage.setItem('swoop_service_cart', JSON.stringify(serviceItems));
    if (providerId) {
      localStorage.setItem('swoop_service_provider', providerId);
    }
    if (providerName) {
      localStorage.setItem('swoop_service_provider_name', providerName);
    }

    // Sync to Firestore
    const auth = getFirebaseAuth();
    if (auth.currentUser && providerId && providerName && serviceItems.length > 0) {
      cartSyncService.saveServiceCart(
        auth.currentUser.uid,
        providerId,
        providerName,
        serviceItems
      ).catch(error => console.error('Error syncing service cart:', error));
    }
  }, [serviceItems, providerId, providerName]);

  const addItem = (item: { id: string; name: string; price: number; image?: string; customization?: ProductCustomization }, newRestaurantId: string, newRestaurantName: string) => {
    const auth = getFirebaseAuth();
    
    // Se il carrello ha prodotti di un altro ristorante, salva quello attuale e inizia uno nuovo
    if (restaurantId && restaurantId !== newRestaurantId) {
      // Salva il carrello corrente su Firestore prima di cambiare
      if (auth.currentUser && items.length > 0) {
        cartSyncService.saveRestaurantCart(
          auth.currentUser.uid,
          restaurantId,
          restaurantName!,
          items
        ).catch(error => console.error('Error saving previous cart:', error));
      }
      
      // Inizia un nuovo carrello
      setItems([{ ...item, quantity: 1, restaurantId: newRestaurantId, restaurantName: newRestaurantName }]);
      setRestaurantId(newRestaurantId);
      setRestaurantName(newRestaurantName);
      return;
    }

    setRestaurantId(newRestaurantId);
    setRestaurantName(newRestaurantName);

    setItems(prev => {
      // Se ha personalizzazione, genera un ID unico per questo item personalizzato
      if (item.customization) {
        const customId = `${item.id}_${Date.now()}`;
        return [...prev, { ...item, id: customId, quantity: 1, restaurantId: newRestaurantId, restaurantName: newRestaurantName }];
      }
      
      // Altrimenti, cerca item esistente senza personalizzazione
      const existing = prev.find(i => i.id === item.id && !i.customization);
      if (existing) {
        return prev.map(i =>
          i.id === item.id && !i.customization ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...item, quantity: 1, restaurantId: newRestaurantId, restaurantName: newRestaurantName }];
    });
  };

  const removeItem = (itemId: string) => {
    const auth = getFirebaseAuth();
    const uid = auth.currentUser?.uid;
    const prevRestaurantId = restaurantId;
    setItems(prev => {
      const existing = prev.find(i => i.id === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map(i =>
          i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i
        );
      }
      const newItems = prev.filter(i => i.id !== itemId);
      if (newItems.length === 0) {
        setRestaurantId(null);
        setRestaurantName(null);
        localStorage.removeItem('swoop_cart_restaurant');
        localStorage.removeItem('swoop_cart_restaurant_name');
        if (uid && prevRestaurantId) {
          cartSyncService
            .deleteCart(uid, prevRestaurantId, 'restaurant')
            .catch((error) => console.error('Error deleting restaurant cart:', error));
        }
      }
      return newItems;
    });
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(itemId);
      return;
    }
    setItems(prev =>
      prev.map(i => (i.id === itemId ? { ...i, quantity } : i))
    );
  };

  const clearCart = () => {
    const auth = getFirebaseAuth();
    const uid = auth.currentUser?.uid;
    const prevRestaurantId = restaurantId;
    setItems([]);
    setRestaurantId(null);
    setRestaurantName(null);
    localStorage.removeItem('swoop_cart');
    localStorage.removeItem('swoop_cart_restaurant');
    localStorage.removeItem('swoop_cart_restaurant_name');
    if (uid && prevRestaurantId) {
      cartSyncService
        .deleteCart(uid, prevRestaurantId, 'restaurant')
        .catch((error) => console.error('Error deleting restaurant cart:', error));
    }
  };

  const getTotal = () => {
    return items.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getItemCount = () => {
    return items.reduce((count, item) => count + item.quantity, 0);
  };

  const getItemQuantity = (itemId: string) => {
    const item = items.find(i => i.id === itemId);
    return item ? item.quantity : 0;
  };

  // Service cart functions
  const addServiceItem = (item: ServiceCartItem) => {
    const auth = getFirebaseAuth();
    
    // If cart has items from another provider, save current and start new
    if (providerId && providerId !== item.providerId) {
      // Save current service cart to Firestore before switching
      if (auth.currentUser && serviceItems.length > 0) {
        cartSyncService.saveServiceCart(
          auth.currentUser.uid,
          providerId,
          providerName!,
          serviceItems
        ).catch(error => console.error('Error saving previous service cart:', error));
      }
      
      // Start new service cart
      setServiceItems([item]);
      setProviderId(item.providerId);
      setProviderName(item.providerName);
      return;
    }

    setProviderId(item.providerId);
    setProviderName(item.providerName);

    setServiceItems(prev => {
      const existing = prev.find(i => i.serviceId === item.serviceId);
      if (existing) {
        return prev.map(i =>
          i.serviceId === item.serviceId ? { ...i, hours: i.hours + item.hours } : i
        );
      }
      return [...prev, item];
    });
  };

  const removeServiceItem = (serviceId: string) => {
    const auth = getFirebaseAuth();
    const uid = auth.currentUser?.uid;
    const prevProviderId = providerId;
    setServiceItems(prev => {
      const newItems = prev.filter(i => i.serviceId !== serviceId);
      if (newItems.length === 0) {
        setProviderId(null);
        setProviderName(null);
        localStorage.removeItem('swoop_service_provider');
        localStorage.removeItem('swoop_service_provider_name');
        if (uid && prevProviderId) {
          cartSyncService
            .deleteCart(uid, prevProviderId, 'service')
            .catch((error) => console.error('Error deleting service cart:', error));
        }
      }
      return newItems;
    });
  };

  const updateServiceHours = (serviceId: string, hours: number) => {
    if (hours <= 0) {
      removeServiceItem(serviceId);
      return;
    }
    setServiceItems(prev =>
      prev.map(i => (i.serviceId === serviceId ? { ...i, hours } : i))
    );
  };

  const updateServiceDetails = (serviceId: string, details: Partial<ServiceCartItem>) => {
    setServiceItems(prev =>
      prev.map(i => (i.serviceId === serviceId ? { ...i, ...details } : i))
    );
  };

  const clearServiceCart = () => {
    const auth = getFirebaseAuth();
    const uid = auth.currentUser?.uid;
    const prevProviderId = providerId;
    setServiceItems([]);
    setProviderId(null);
    setProviderName(null);
    localStorage.removeItem('swoop_service_cart');
    localStorage.removeItem('swoop_service_provider');
    localStorage.removeItem('swoop_service_provider_name');
    if (uid && prevProviderId) {
      cartSyncService
        .deleteCart(uid, prevProviderId, 'service')
        .catch((error) => console.error('Error deleting service cart:', error));
    }
  };

  const getServiceTotal = () => {
    return serviceItems.reduce((total, item) => {
      if (item.priceType === 'hourly') {
        return total + item.price * item.hours;
      }
      return total + item.price;
    }, 0);
  };

  const getServiceItemCount = () => {
    return serviceItems.length;
  };

  return (
    <CartContext.Provider
      value={{
        // Restaurant cart
        items,
        restaurantId,
        restaurantName,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        getTotal,
        getItemCount,
        getItemQuantity,
        // Service cart
        serviceItems,
        providerId,
        providerName,
        cartType,
        addServiceItem,
        removeServiceItem,
        updateServiceHours,
        updateServiceDetails,
        clearServiceCart,
        getServiceTotal,
        getServiceItemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
