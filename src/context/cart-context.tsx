
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { ProductData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";

export interface CartItem extends ProductData {
  quantity: number;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: ProductData) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  totalPrice: number;
  isCartSidePanelOpen: boolean;
  openCartSidePanel: (product: ProductData) => void;
  closeCartSidePanel: () => void;
  lastAddedItem: CartItem | null;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const { toast } = useToast();
  const [isCartSidePanelOpen, setIsCartSidePanelOpen] = useState(false);
  const [lastAddedItem, setLastAddedItem] = useState<CartItem | null>(null);

  useEffect(() => {
    try {
      const storedCart = localStorage.getItem('cartItems');
      if (storedCart) {
        setCartItems(JSON.parse(storedCart));
      }
    } catch (error) {
      console.error("Failed to parse cart items from localStorage", error);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('cartItems', JSON.stringify(cartItems));
  }, [cartItems]);

  const openCartSidePanel = (product: ProductData) => {
    const itemInCart = cartItems.find(item => item.id === product.id) || { ...product, quantity: 0 };
    setLastAddedItem({ ...itemInCart, quantity: itemInCart.quantity + 1 });
    setIsCartSidePanelOpen(true);
  };
  
  const closeCartSidePanel = () => {
    setIsCartSidePanelOpen(false);
    setLastAddedItem(null);
  };

  const addToCart = (product: ProductData) => {
    const existingItem = cartItems.find((item) => item.id === product.id);

    if (existingItem) {
      if (existingItem.quantity < product.stock) {
        setCartItems((prevItems) =>
          prevItems.map((item) =>
            item.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        );
        openCartSidePanel(product);
      } else {
        toast({
          title: 'Stock máximo alcanzado',
          description: `No puedes añadir más de ${product.stock} unidades de ${product.name}.`,
          variant: 'destructive',
        });
      }
    } else {
      if (product.stock > 0) {
        setCartItems((prevItems) => [...prevItems, { ...product, quantity: 1 }]);
        openCartSidePanel(product);
      } else {
        toast({
          title: 'Sin Stock',
          description: `El producto ${product.name} está agotado.`,
          variant: 'destructive',
        });
      }
    }
  };

  const removeFromCart = (productId: string) => {
    setCartItems(prevItems => prevItems.filter(item => item.id !== productId));
    toast({
        title: "Producto eliminado",
        description: `El producto ha sido eliminado del carrito.`,
    });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    const itemInCart = cartItems.find((item) => item.id === productId);

    if (!itemInCart) {
      return;
    }
    
    if (quantity < 1) {
      setCartItems((prevItems) =>
        prevItems.filter((item) => item.id !== productId)
      );
    } else if (quantity > itemInCart.stock) {
      toast({
        title: 'Stock máximo alcanzado',
        description: `No puedes añadir más de ${itemInCart.stock} unidades.`,
        variant: 'destructive',
      });
      setCartItems((prevItems) =>
        prevItems.map((item) =>
          item.id === productId ? { ...item, quantity: itemInCart.stock } : item
        )
      );
    } else {
      setCartItems((prevItems) =>
        prevItems.map((item) =>
          item.id === productId ? { ...item, quantity } : item
        )
      );
    }
  };
  
  const clearCart = () => {
    setCartItems([]);
     toast({
        title: "Carrito vaciado",
        description: `Todos los productos han sido eliminados del carrito.`,
    });
  };

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);


  return (
    <CartContext.Provider value={{ cartItems, addToCart, removeFromCart, updateQuantity, clearCart, cartCount, totalPrice, isCartSidePanelOpen, openCartSidePanel, closeCartSidePanel, lastAddedItem }}>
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
