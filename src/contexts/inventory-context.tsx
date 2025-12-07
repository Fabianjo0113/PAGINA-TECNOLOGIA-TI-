
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { getInventarioEquipos, getStockMovements } from '@/lib/actions';
import type { InventarioEquipoData, StockMovementData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";

interface InventoryContextType {
  products: (InventarioEquipoData & { id: string })[];
  movements: StockMovementData[];
  addStockMovement: (movement: Omit<StockMovementData, 'id'>) => void;
  refreshProducts: () => Promise<void>;
  refreshMovements: () => void;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<(InventarioEquipoData & { id: string })[]>([]);
  const [movements, setMovements] = useState<StockMovementData[]>([]);
  const { toast } = useToast();

  const fetchProducts = useCallback(async () => {
    try {
      const fetchedProducts = await getInventarioEquipos();
      setProducts(fetchedProducts);
    } catch (error) {
      console.error("Failed to fetch inventory products:", error);
    }
  }, []);

  const fetchMovements = useCallback(async () => {
    // In a real app, this would fetch from Firestore.
    // We continue using localStorage for this example's scope.
    try {
      const storedMovements = localStorage.getItem('stockMovements');
      if (storedMovements) {
        setMovements(JSON.parse(storedMovements));
      }
    } catch (e) {
      console.error("Could not parse stock movements from local storage", e);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchMovements();
  }, [fetchProducts, fetchMovements]);

  useEffect(() => {
    try {
      localStorage.setItem('stockMovements', JSON.stringify(movements));
    } catch (e) {
        console.error("Could not save stock movements to local storage", e);
    }
  }, [movements]);
  
  const addStockMovement = async (movement: Omit<StockMovementData, 'id'>) => {
    const newMovement: StockMovementData = {
        ...movement,
        id: new Date().toISOString() + Math.random(),
    };
    
    setMovements(prev => [...prev, newMovement]);
    // After adding a movement, we must refresh the product list to get updated stock.
    await fetchProducts();
  };

  const value = {
    products,
    movements,
    addStockMovement,
    refreshProducts: fetchProducts,
    refreshMovements: fetchMovements,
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
