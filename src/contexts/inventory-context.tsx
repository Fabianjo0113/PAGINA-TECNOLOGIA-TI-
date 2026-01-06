
"use client";

import { useInventoryStore } from "@/store/inventory-store";
import React, { createContext, useContext, ReactNode, useEffect } from 'react';

// This context is now a lightweight wrapper around the Zustand store.
// Its primary purpose is to provide the data to components without them needing to import Zustand directly,
// maintaining a separation of concerns.

const InventoryContext = createContext<ReturnType<typeof useInventoryStore> | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
    const store = useInventoryStore();

    useEffect(() => {
        // Initialize the Zustand store with data from the database
        // when the provider mounts.
        store.refreshProducts();
        store.refreshMovements();
    }, [store]);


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
