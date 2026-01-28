"use client";

import React, { createContext, useContext, ReactNode, useEffect, useState, useCallback } from 'react';
import type { InventarioEquipoData, StockMovementData, SedeData } from '@/lib/schema';
import { useAuth } from '@/hooks/use-auth';
import { getSedes } from '@/lib/actions/sedes';
import { getInventarioEquipos } from '@/lib/actions/inventory';
import { fetchMovementsFromDB } from '@/lib/services/inventory-service';

// The context type now mirrors the Zustand store state and includes sedes
interface InventoryContextType {
    products: (InventarioEquipoData & { id: string })[];
    movements: StockMovementData[];
    sedes: (SedeData & { id: string })[];
    loading: boolean;
    refreshProducts: () => Promise<void>;
    refreshMovements: () => Promise<void>;
    refreshSedes: () => Promise<void>;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
    const { user, loading: authLoading } = useAuth();
    const [products, setProducts] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const [movements, setMovements] = useState<StockMovementData[]>([]);
    const [sedes, setSedes] = useState<(SedeData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);

    const refreshProducts = useCallback(async () => {
        setLoading(true);
        try {
            const fetchedProducts = await getInventarioEquipos();
            setProducts(fetchedProducts);
        } catch (error) {
            console.error("Context fetchProducts error:", error);
        } finally {
            setLoading(false);
        }
    }, []);
    
    const refreshMovements = useCallback(async () => {
        try {
            const fetchedMovements = await fetchMovementsFromDB();
            setMovements(fetchedMovements);
        } catch (error) {
            console.error("Context fetchMovements error:", error);
        }
    }, []);

    const refreshSedes = useCallback(async () => {
        try {
            const fetchedSedes = await getSedes();
            setSedes(fetchedSedes);
        } catch (error) {
            console.error("Context fetchSedes error:", error);
        }
    }, []);

    useEffect(() => {
        if (user && !authLoading) {
            refreshProducts();
            refreshMovements();
            refreshSedes();
        } else if (!authLoading) {
            setLoading(false);
        }
    }, [user, authLoading, refreshProducts, refreshMovements, refreshSedes]);

    const value = {
        products,
        movements,
        sedes,
        loading,
        refreshProducts,
        refreshMovements,
        refreshSedes,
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