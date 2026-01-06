
"use client";

import { useInventoryStore } from "@/store/inventory-store";
import React, { createContext, useContext, ReactNode, useEffect, useCallback } from 'react';

// This context is now a lightweight wrapper around the Zustand store.
// Its primary purpose is to provide the data to components without them needing to import Zustand directly,
// maintaining a separation of concerns.

const InventoryContext = createContext<ReturnType<typeof useInventoryStore> | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
    const store = useInventoryStore();
    const { refreshProducts, refreshMovements } = store;

    useEffect(() => {
        // Initialize the Zustand store with data from the database
        // when the provider mounts. We pass the functions to the dependency array
        // to ensure this effect runs only once, preventing an infinite loop.
        refreshProducts();
        refreshMovements();
    }, [refreshProducts, refreshMovements]);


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
