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
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const { toast } = useToast();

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

  const addToCart = (product: ProductData) => {
    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.id === product.id);
      if (existingItem) {
        if (existingItem.quantity < product.stock) {
            toast({
                title: "Producto añadido",
                description: `${product.name} ha sido añadido al carrito.`,
            });
            return prevItems.map(item =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
          );
        } else {
            toast({
                title: "Stock máximo alcanzado",
                description: `No puedes añadir más de ${product.stock} unidades de ${product.name}.`,
                variant: "destructive",
            });
          return prevItems;
        }
      } else {
        if (1 <= product.stock) {
            toast({
                title: "Producto añadido",
                description: `${product.name} ha sido añadido al carrito.`,
            });
            return [...prevItems, { ...product, quantity: 1 }];
        } else {
             toast({
                title: "Sin Stock",
                description: `El producto ${product.name} está agotado.`,
                variant: "destructive",
            });
            return prevItems;
        }
      }
    });
  };

  const removeFromCart = (productId: string) => {
    setCartItems(prevItems => prevItems.filter(item => item.id !== productId));
    toast({
        title: "Producto eliminado",
        description: `El producto ha sido eliminado del carrito.`,
    });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    setCartItems(prevItems =>
      prevItems.map(item => {
        if (item.id === productId) {
          if (quantity > 0 && quantity <= item.stock) {
            return { ...item, quantity };
          } else if (quantity > item.stock) {
              toast({
                title: "Stock máximo alcanzado",
                description: `No puedes añadir más de ${item.stock} unidades.`,
                variant: "destructive",
            });
            return { ...item, quantity: item.stock };
          }
          return null; // Will be filtered out
        }
        return item;
      }).filter(Boolean) as CartItem[]
    );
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
    <CartContext.Provider value={{ cartItems, addToCart, removeFromCart, updateQuantity, clearCart, cartCount, totalPrice }}>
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
