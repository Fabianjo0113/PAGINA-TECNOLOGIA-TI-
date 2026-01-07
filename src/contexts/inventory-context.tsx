
"use client";

import { useInventoryStore } from "@/store/inventory-store";
import React, { createContext, useContext, ReactNode, useEffect, useCallback } from 'react';

const InventoryContext = createContext<ReturnType<typeof useInventoryStore> | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
    const store = useInventoryStore();

    useEffect(() => {
        // This effect runs only once when the provider mounts.
        // It's the designated place to initialize the store's data.
        store.refreshProducts();
        store.refreshMovements();
    }, [store.refreshProducts, store.refreshMovements]);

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
