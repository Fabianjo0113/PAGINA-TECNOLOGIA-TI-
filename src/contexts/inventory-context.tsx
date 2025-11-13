
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { getInventarioEquipos, getStockMovements } from '@/lib/actions';
import type { InventarioEquipoData, StockMovementData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";

interface InventoryContextType {
  products: (InventarioEquipoData & { id: string })[];
  movements: StockMovementData[];
  loading: boolean;
  addStockMovement: (movement: Omit<StockMovementData, 'id'>) => void;
  refreshProducts: () => void;
  refreshMovements: () => void;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<(InventarioEquipoData & { id: string })[]>([]);
  const [movements, setMovements] = useState<StockMovementData[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const fetchedProducts = await getInventarioEquipos();
      setProducts(fetchedProducts);
    } catch (error) {
      console.error("Failed to fetch inventory products:", error);
    } finally {
      setLoading(false);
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
    await fetchProducts();
  };

  const value = {
    products,
    movements,
    loading,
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
