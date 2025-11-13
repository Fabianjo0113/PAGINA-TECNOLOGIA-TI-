
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { getInventarioEquipos, updateInventarioEquipo, saveInventarioEquipo } from '@/lib/actions';
import type { InventarioEquipoData, StockMovementData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";

interface InventoryContextType {
  products: (InventarioEquipoData & { id: string })[];
  movements: StockMovementData[];
  loading: boolean;
  addStockMovement: (movement: Omit<StockMovementData, 'id'>) => void;
  refreshProducts: () => void;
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
      // Corrected to fetch from the main inventory collection
      const fetchedProducts = await getInventarioEquipos();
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
  
  const addStockMovement = async (movement: Omit<StockMovementData, 'id'>) => {
    const newMovement: StockMovementData = {
        ...movement,
        id: new Date().toISOString() + Math.random(),
    };
    
    setMovements(prev => [...prev, newMovement]);

    const product = products.find(p => p.id === movement.productId);
    if (product) {
        // This is a simplification. A real app would need a proper stock management system,
        // but for this context, we assume stock is not directly managed on the InventarioEquipoData.
        // We just record the movement.
        await fetchProducts(); // Refresh to reflect any backend changes if they were to happen.
    }
  };

  const value = {
    products,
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
