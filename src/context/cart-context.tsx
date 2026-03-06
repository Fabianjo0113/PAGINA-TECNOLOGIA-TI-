

"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { ProductData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";

export interface CartItem extends ProductData {
  id: string;
  quantity: number;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: ProductData & { id: string }) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalPrice: number;
  cartCount: number;
  isCartSidePanelOpen: boolean;
  openCartSidePanel: () => void;
  closeCartSidePanel: () => void;
  sourceInfo: { taskId?: string; assetId?: string };
  setSourceInfo: (info: { taskId?: string | null; assetId?: string | null }) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartSidePanelOpen, setIsCartSidePanelOpen] = useState(false);
  const [sourceInfo, setSourceInfo] = useState<{ taskId?: string; assetId?: string }>({});
  const { toast } = useToast();

  useEffect(() => {
    const storedCart = localStorage.getItem('cart');
    if (storedCart) {
      setCartItems(JSON.parse(storedCart));
    }
    const storedSourceInfo = localStorage.getItem('cartSourceInfo');
    if (storedSourceInfo) {
      setSourceInfo(JSON.parse(storedSourceInfo));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    localStorage.setItem('cartSourceInfo', JSON.stringify(sourceInfo));
  }, [sourceInfo]);


  const addToCart = (product: ProductData & { id: string }) => {
    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.id === product.id);
      if (existingItem) {
        const newQuantity = existingItem.quantity + 1;
        if (newQuantity > product.stock) {
            toast({ title: "Stock insuficiente", description: `No puedes agregar más de ${product.stock} unidades de este producto.`, variant: "destructive" });
            return prevItems;
        }
        return prevItems.map(item =>
          item.id === product.id ? { ...item, quantity: newQuantity } : item
        );
      } else {
        if (1 > product.stock) {
            toast({ title: "Stock insuficiente", description: "Este producto está agotado.", variant: "destructive" });
            return prevItems;
        }
        return [...prevItems, { ...product, quantity: 1 }];
      }
    });
    setIsCartSidePanelOpen(true);
  };

  const removeFromCart = (productId: string) => {
    setCartItems(prevItems => prevItems.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    setCartItems(prevItems =>
      prevItems.map(item => {
        if (item.id === productId) {
          const newQuantity = Math.max(1, Math.min(quantity, item.stock));
           if (quantity > item.stock) {
             toast({ title: "Stock insuficiente", description: `Solo hay ${item.stock} unidades disponibles.`, variant: "destructive" });
           }
          return { ...item, quantity: newQuantity };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCartItems([]);
    setSourceInfo({});
  };

  const totalPrice = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  const cartCount = cartItems.reduce((count, item) => count + item.quantity, 0);

  const openCartSidePanel = () => setIsCartSidePanelOpen(true);
  const closeCartSidePanel = () => setIsCartSidePanelOpen(false);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalPrice,
        cartCount,
        isCartSidePanelOpen,
        openCartSidePanel,
        closeCartSidePanel,
        sourceInfo,
        setSourceInfo: (info) => setSourceInfo({ taskId: info.taskId || undefined, assetId: info.assetId || undefined }),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

    