"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  cartCount,
  cartSubtotal,
  toCartItem,
  type CartItem,
} from "@/lib/cart";
import type { Product } from "@/lib/products";

const STORAGE_KEY = "shoplite-cart";
const EMPTY_CART: CartItem[] = [];

// `isLoaded` is false for the server render and the first hydration render,
// then true in the browser. This lets the first client render match the
// server HTML before browser-only cart data is shown.
const subscribeToHydration = () => () => {};
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => false;

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  isLoaded: boolean;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadFromStorage(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_CART;
    const parsed = JSON.parse(raw) as CartItem[];
    return Array.isArray(parsed) ? parsed : EMPTY_CART;
  } catch {
    return EMPTY_CART;
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  // Lazy initializer: read localStorage once when state is created in the
  // browser, instead of rendering empty and then calling setState in an
  // effect. The server initializer returns EMPTY_CART.
  const [items, setItems] = useState<CartItem[]>(loadFromStorage);
  const isLoaded = useSyncExternalStore(
      subscribeToHydration,
      getHydratedSnapshot,
      getServerHydratedSnapshot,
  );
  const [isCartOpen, setCartOpen] = useState(false);

  // Hide browser-only items until hydration has finished, so the first
  // client render matches the server-rendered empty cart.
  const visibleItems = isLoaded ? items : EMPTY_CART;

  // Persist on every change (after the initial load).
  useEffect(() => {
    if (isLoaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, isLoaded]);

  const addItem = useCallback((product: Product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) =>
            i.id === product.id
                ? { ...i, quantity: Math.min(i.quantity + quantity, 99) }
                : i,
        );
      }
      return [...prev, toCartItem(product, quantity)];
    });
  }, []);

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const updateQuantity = useCallback((id: number, quantity: number) => {
    setItems((prev) =>
        quantity <= 0
            ? prev.filter((i) => i.id !== id)
            : prev.map((i) => (i.id === id ? { ...i, quantity: Math.min(quantity, 99) } : i)),
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
      () => ({
        items: visibleItems,
        count: cartCount(visibleItems),
        subtotal: cartSubtotal(visibleItems),
        isLoaded,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        isCartOpen,
        setCartOpen,
      }),
      [
        visibleItems,
        isLoaded,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        isCartOpen,
      ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}