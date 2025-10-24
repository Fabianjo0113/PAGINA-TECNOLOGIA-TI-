"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from 'react';
import { getProducts } from '@/lib/actions'; // Using the unified product actions
import type { ProductData, StockMovementData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';

export interface ProductWithQuantity extends ProductData {
    id: string;
    quantity: number;
}

interface InventoryContextType {
  products: ProductWithQuantity[];
  productsWithQuantity: ProductWithQuantity[];
  movements: StockMovementData[];
  loading: boolean;
  addStockMovement: (movement: Omit<StockMovementData, 'id'>) => void;
  refreshProducts: () => void;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
  const [movements, setMovements] = useState<StockMovementData[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      // This now fetches from the central 'products' collection (e-lab)
      const fetchedProducts = await getProducts();
      setProducts(fetchedProducts);
    } catch (error) {
      console.error("Failed to fetch inventory products:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    try {
      const storedMovements = localStorage.getItem('stockMovements');
      if (storedMovements) {
        setMovements(JSON.parse(storedMovements));
      }
    } catch (e) {
      console.error("Could not parse stock movements from local storage", e);
    }
  }, [fetchProducts]);

  useEffect(() => {
    try {
      localStorage.setItem('stockMovements', JSON.stringify(movements));
    } catch (e) {
        console.error("Could not save stock movements to local storage", e);
    }
  }, [movements]);
  
  const addStockMovement = (movement: Omit<StockMovementData, 'id'>) => {
    const newMovement: StockMovementData = {
        ...movement,
        id: new Date().toISOString() + Math.random(),
    };
    setMovements(prev => [...prev, newMovement]);
  };

  const productsWithQuantity = useMemo((): ProductWithQuantity[] => {
    const stockMap = new Map<string, number>();

    products.forEach(p => {
        stockMap.set(p.id, p.stock || 0);
    });
    
    // Apply local movements for optimistic UI updates
    movements.forEach(m => {
        const currentStock = stockMap.get(m.productId) || 0;
        if (m.type === 'in') {
            stockMap.set(m.productId, currentStock + m.quantity);
        } else {
            stockMap.set(m.productId, currentStock - m.quantity);
        }
    });

    return products.map(p => ({
        ...p,
        quantity: stockMap.get(p.id) ?? p.stock ?? 0,
        // Ensure name and codigo are passed through
        name: p.name,
        codigo: p.codigo
    }));
  }, [products, movements]);


  const value = {
    products: productsWithQuantity,
    productsWithQuantity,
    movements,
    loading,
    addStockMovement,
    refreshProducts: fetchProducts,
  };

  return (
    <InventoryContext.Provider value={value}>
      {children}
    </InventoryContext.Provider>
  );
}

export function useInventory() {
  const context = useContext(InventoryContext);
  if (context === undefined) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
}
