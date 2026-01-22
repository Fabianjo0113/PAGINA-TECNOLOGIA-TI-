
"use client";

import React, { createContext, useContext, ReactNode, useEffect } from 'react';
import { useInventoryStore } from '@/store/inventory-store';
import type { InventarioEquipoData, StockMovementData } from '@/lib/schema';
import { useAuth } from '@/hooks/use-auth';

// The context type now mirrors the Zustand store state
interface InventoryContextType {
    products: (InventarioEquipoData & { id: string })[];
    movements: StockMovementData[];
    loading: boolean;
    refreshProducts: () => Promise<void>;
    refreshMovements: () => Promise<void>;
    addStockMovement: (movement: Omit<StockMovementData, 'id' | 'date'> & { date?: string }) => Promise<{ success: boolean, error?: string }>;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
    const store = useInventoryStore();
    const { user, loading: authLoading } = useAuth();
    const { fetchProducts, fetchMovements } = store;

    useEffect(() => {
        if (user && !authLoading) {
            fetchProducts();
            fetchMovements();
        }
    }, [user, authLoading, fetchProducts, fetchMovements]);

    // The value provided to the context is now the state and actions from the Zustand store.
    return (
        <InventoryContext.Provider value={store}>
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
