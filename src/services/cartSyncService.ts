import { doc, setDoc, getDoc, collection, query, where, getDocs, deleteDoc } from 'firebase/firestore';
import { getFirebaseFirestore } from '../config/firebase';
import { CartItem, ServiceCartItem } from '../context/CartContext';

export interface FirestoreCart {
  userId: string;
  restaurantId?: string;
  restaurantName?: string;
  providerId?: string;
  providerName?: string;
  items: CartItem[];
  serviceItems: ServiceCartItem[];
  type: 'restaurant' | 'service';
  updatedAt: Date;
  createdAt: Date;
}

export interface CartGroup {
  id: string;
  name: string;
  type: 'restaurant' | 'service';
  items: CartItem[];
  serviceItems: ServiceCartItem[];
  total: number;
  itemCount: number;
}

class CartSyncService {
  private getDb() {
    return getFirebaseFirestore();
  }

  // Save restaurant cart to Firestore
  async saveRestaurantCart(
    userId: string,
    restaurantId: string,
    restaurantName: string,
    items: CartItem[]
  ): Promise<void> {
    try {
      const db = this.getDb();
      const cartRef = doc(db, 'userCarts', `${userId}_${restaurantId}`);
      const cartData: FirestoreCart = {
        userId,
        restaurantId,
        restaurantName,
        items,
        serviceItems: [],
        type: 'restaurant',
        updatedAt: new Date(),
        createdAt: new Date(),
      };

      await setDoc(cartRef, cartData, { merge: true });
    } catch (error) {
      console.error('Error saving restaurant cart:', error);
      throw error;
    }
  }

  // Save service cart to Firestore
  async saveServiceCart(
    userId: string,
    providerId: string,
    providerName: string,
    serviceItems: ServiceCartItem[]
  ): Promise<void> {
    try {
      const db = this.getDb();
      const cartRef = doc(db, 'userCarts', `${userId}_service_${providerId}`);
      const cartData: FirestoreCart = {
        userId,
        providerId,
        providerName,
        items: [],
        serviceItems,
        type: 'service',
        updatedAt: new Date(),
        createdAt: new Date(),
      };

      await setDoc(cartRef, cartData, { merge: true });
    } catch (error) {
      console.error('Error saving service cart:', error);
      throw error;
    }
  }

  // Get all carts for a user (multiple restaurants/services)
  async getAllUserCarts(userId: string): Promise<FirestoreCart[]> {
    try {
      const db = this.getDb();
      const cartsQuery = query(
        collection(db, 'userCarts'),
        where('userId', '==', userId)
      );

      const snapshot = await getDocs(cartsQuery);
      const carts: FirestoreCart[] = [];

      snapshot.forEach((doc) => {
        const data = doc.data() as FirestoreCart;
        // Filter out empty carts
        if (data.items.length > 0 || data.serviceItems.length > 0) {
          carts.push({
            ...data,
            createdAt: data.createdAt instanceof Date ? data.createdAt : (data.createdAt as any).toDate(),
            updatedAt: data.updatedAt instanceof Date ? data.updatedAt : (data.updatedAt as any).toDate(),
          });
        }
      });

      return carts;
    } catch (error) {
      console.error('Error getting user carts:', error);
      return [];
    }
  }

  // Get cart groups for dropdown display
  async getCartGroups(userId: string): Promise<CartGroup[]> {
    try {
      const carts = await this.getAllUserCarts(userId);
      
      return carts.map((cart) => {
        const isRestaurant = cart.type === 'restaurant';
        const items = isRestaurant ? cart.items : [];
        const serviceItems = !isRestaurant ? cart.serviceItems : [];
        
        const total = isRestaurant
          ? items.reduce((sum, item) => sum + item.price * item.quantity, 0)
          : serviceItems.reduce((sum, item) => {
              const itemPrice = item.priceType === 'hourly' ? item.price * item.hours : item.price;
              return sum + itemPrice;
            }, 0);

        const itemCount = isRestaurant
          ? items.reduce((sum, item) => sum + item.quantity, 0)
          : serviceItems.length;

        return {
          id: isRestaurant ? cart.restaurantId! : cart.providerId!,
          name: isRestaurant ? cart.restaurantName! : cart.providerName!,
          type: cart.type,
          items,
          serviceItems,
          total,
          itemCount,
        };
      });
    } catch (error) {
      console.error('Error getting cart groups:', error);
      return [];
    }
  }

  // Delete a specific cart
  async deleteCart(userId: string, cartId: string, type: 'restaurant' | 'service'): Promise<void> {
    try {
      const db = this.getDb();
      const docId = type === 'restaurant' ? `${userId}_${cartId}` : `${userId}_service_${cartId}`;
      const cartRef = doc(db, 'userCarts', docId);
      await deleteDoc(cartRef);
    } catch (error) {
      console.error('Error deleting cart:', error);
      throw error;
    }
  }

  // Get specific restaurant cart
  async getRestaurantCart(userId: string, restaurantId: string): Promise<CartItem[]> {
    try {
      const db = this.getDb();
      const cartRef = doc(db, 'userCarts', `${userId}_${restaurantId}`);
      const cartDoc = await getDoc(cartRef);

      if (cartDoc.exists()) {
        const data = cartDoc.data() as FirestoreCart;
        return data.items || [];
      }

      return [];
    } catch (error) {
      console.error('Error getting restaurant cart:', error);
      return [];
    }
  }

  // Get specific service cart
  async getServiceCart(userId: string, providerId: string): Promise<ServiceCartItem[]> {
    try {
      const db = this.getDb();
      const cartRef = doc(db, 'userCarts', `${userId}_service_${providerId}`);
      const cartDoc = await getDoc(cartRef);

      if (cartDoc.exists()) {
        const data = cartDoc.data() as FirestoreCart;
        return data.serviceItems || [];
      }

      return [];
    } catch (error) {
      console.error('Error getting service cart:', error);
      return [];
    }
  }

  // Clear all carts for a user
  async clearAllCarts(userId: string): Promise<void> {
    try {
      const carts = await this.getAllUserCarts(userId);
      const db = this.getDb();
      const deletePromises = carts.map((cart) => {
        const docId = cart.type === 'restaurant' 
          ? `${userId}_${cart.restaurantId}` 
          : `${userId}_service_${cart.providerId}`;
        return deleteDoc(doc(db, 'userCarts', docId));
      });

      await Promise.all(deletePromises);
    } catch (error) {
      console.error('Error clearing all carts:', error);
      throw error;
    }
  }
}

export const cartSyncService = new CartSyncService();
