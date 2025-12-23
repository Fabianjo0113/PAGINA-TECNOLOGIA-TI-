
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { getInventarioEquipos, getStockMovements, updateInventarioEquipo, saveStockMovement } from '@/lib/actions';
import type { InventarioEquipoData, StockMovementData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useInventoryStore } from '@/store/inventory-store';

interface InventoryContextType {
  products: (InventarioEquipoData & { id: string })[];
  movements: StockMovementData[];
  addStockMovement: (movement: Omit<StockMovementData, 'id'>) => Promise<boolean>;
  refreshProducts: () => Promise<void>;
  refreshMovements: () => void;
  loading: boolean;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
    const { 
        products, 
        movements: zustandMovements, // Not used as we keep it local for now
        loading, 
        fetchProducts, 
        addStockMovement: zustandAddMovement,
    } = useInventoryStore();

    const [localMovements, setLocalMovements] = useState<StockMovementData[]>([]);
    const { toast } = useToast();

    // Load local movements from localStorage on mount
    useEffect(() => {
        try {
            const storedMovements = localStorage.getItem('stockMovements');
            if (storedMovements) {
                setLocalMovements(JSON.parse(storedMovements));
            }
        } catch (e) {
            console.error("Could not parse stock movements from local storage", e);
        }
    }, []);

    // Save local movements to localStorage whenever they change
    useEffect(() => {
        try {
            localStorage.setItem('stockMovements', JSON.stringify(localMovements));
        } catch (e) {
            console.error("Could not save stock movements to local storage", e);
        }
    }, [localMovements]);

    const addLocalStockMovement = useCallback(async (movement: Omit<StockMovementData, 'id'>): Promise<boolean> => {
        const result = await zustandAddMovement(movement);
        if (result.success) {
            const newMovement: StockMovementData = {
                ...movement,
                id: new Date().toISOString() + Math.random(),
                date: new Date().toISOString(),
            };
            setLocalMovements(prev => [...prev, newMovement]);
            return true;
        } else {
            toast({ title: "Error de Stock", description: result.error, variant: 'destructive' });
            return false;
        }
    }, [zustandAddMovement, toast]);

    const refreshMovements = useCallback(() => {
        // This function will be useful when we migrate movements to Firestore
        // For now, it does nothing as movements are local.
    }, []);
    
    const value = {
        products,
        movements: localMovements,
        addStockMovement: addLocalStockMovement,
        refreshProducts: fetchProducts,
        refreshMovements,
        loading,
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
