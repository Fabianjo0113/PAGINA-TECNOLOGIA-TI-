
"use client";

import React, { createContext, useContext, ReactNode, useState, useEffect, useCallback } from 'react';
import { fetchInventoryFromDB, fetchMovementsFromDB, saveMovementToDB, updateProductStockInDB } from '@/lib/services/inventory-service';
import type { InventarioEquipoData, StockMovementData } from '@/lib/schema';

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
    const [products, setProducts] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const [movements, setMovements] = useState<StockMovementData[]>([]);
    const [loading, setLoading] = useState(true);

    const refreshProducts = useCallback(async () => {
        try {
            const fetchedProducts = await fetchInventoryFromDB();
            setProducts(fetchedProducts);
        } catch (error) {
            console.error("Context refreshProducts error:", error);
        }
    }, []);

    const refreshMovements = useCallback(async () => {
        try {
            const fetchedMovements = await fetchMovementsFromDB();
            setMovements(fetchedMovements);
        } catch (error) {
            console.error("Context refreshMovements error:", error);
        }
    }, []);
    
    const addStockMovement = async (movement: Omit<StockMovementData, 'id' | 'date'> & { date?: string }) => {
        const product = products.find(p => p.id === movement.productId);
        if (!product) return { success: false, error: "Producto no encontrado." };
        const currentStock = product.stock || 0;
        let newStock = movement.type === 'in' ? currentStock + movement.quantity : currentStock - movement.quantity;
        if (newStock < 0) return { success: false, error: `Stock insuficiente para ${product.nombre}.` };

        const stockUpdateResult = await updateProductStockInDB(movement.productId, newStock);
        if (stockUpdateResult.success) {
            const movementResult = await saveMovementToDB({ ...movement, date: new Date().toISOString() });
            if (movementResult.success) {
                await refreshProducts();
                await refreshMovements();
                return { success: true };
            } else {
                await updateProductStockInDB(movement.productId, currentStock); // Revert
                return { success: false, error: movementResult.error };
            }
        }
        return { success: false, error: stockUpdateResult.error };
    };

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            await Promise.all([refreshProducts(), refreshMovements()]);
            setLoading(false);
        };
        loadData();
    }, [refreshProducts, refreshMovements]);
    
    const value = { products, movements, loading, refreshProducts, refreshMovements, addStockMovement };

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

    