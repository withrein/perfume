import { create } from 'zustand';
import { api } from '@/lib/api-client';

interface CartItem {
  id: number;
  productId: number;
  quantity: number;
  product: {
    id: number;
    name: string;
    price: string;
    images: string[];
    brand: {
      name: string;
    };
  };
}

interface CartStore {
  items: CartItem[];
  isLoading: boolean;
  fetchCart: () => Promise<void>;
  addItem: (productId: number, quantity: number) => Promise<void>;
  updateQuantity: (productId: number, quantity: number) => Promise<void>;
  removeItem: (productId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  getTotalPrice: () => number;
  getTotalItems: () => number;
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  isLoading: false,

  fetchCart: async () => {
    set({ isLoading: true });
    try {
      const response = await api.cart.get();
      set({ items: response.data, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch cart:', error);
      set({ isLoading: false });
    }
  },

  addItem: async (productId: number, quantity: number) => {
    try {
      await api.cart.add(productId, quantity);
      await get().fetchCart();
    } catch (error) {
      console.error('Failed to add item:', error);
      throw error;
    }
  },

  updateQuantity: async (productId: number, quantity: number) => {
    try {
      await api.cart.update(productId, quantity);
      await get().fetchCart();
    } catch (error) {
      console.error('Failed to update quantity:', error);
      throw error;
    }
  },

  removeItem: async (productId: number) => {
    try {
      await api.cart.remove(productId);
      await get().fetchCart();
    } catch (error) {
      console.error('Failed to remove item:', error);
      throw error;
    }
  },

  clearCart: async () => {
    try {
      await api.cart.clear();
      set({ items: [] });
    } catch (error) {
      console.error('Failed to clear cart:', error);
      throw error;
    }
  },

  getTotalPrice: () => {
    return get().items.reduce((total, item) => {
      return total + parseFloat(item.product.price) * item.quantity;
    }, 0);
  },

  getTotalItems: () => {
    return get().items.reduce((total, item) => total + item.quantity, 0);
  },
}));
