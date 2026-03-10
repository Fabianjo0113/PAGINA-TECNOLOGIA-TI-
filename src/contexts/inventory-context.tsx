
"use client";

import React, { type ReactNode, createContext, useContext, useEffect, useCallback, useState, useMemo } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, Timestamp } from 'firebase/firestore';
import { fetchMovementsFromDB, saveMovementToDB, updateProductStockInDB } from '@/lib/services/inventory-service';
import { getInventarioEquipos, getProductsForInventoryAdmin } from '@/lib/actions/inventory';
import { getSedes } from '@/lib/actions/sedes';
import type { InventarioEquipoData, StockMovementData, SedeData, InventarioProductoData } from '@/lib/schema';

interface InventoryState {
  equipos: (InventarioEquipoData & { id: string })[]; // Main equipment
  products: (InventarioProductoData & { id: string })[]; // Spare parts
  movements: StockMovementData[];
  sedes: (SedeData & { id: string })[];
  loading: boolean;
  fetchAllData: () => Promise<void>;
  addStockMovement: (movement: Omit<StockMovementData, 'id' | 'date'> & { date?: string }) => Promise<{ success: boolean, error?: string }>;
  refreshEquipos: () => Promise<void>;
  refreshProducts: () => Promise<void>;
  refreshMovements: () => Promise<void>;
  refreshSedes: () => Promise<void>;
}

const InventoryContext = createContext<InventoryState | undefined>(undefined);

export const InventoryProvider = ({ children }: { children: ReactNode }) => {
    const [equipos, setEquipos] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const [products, setProducts] = useState<(InventarioProductoData & { id: string })[]>([]);
    const [movements, setMovements] = useState<StockMovementData[]>([]);
    const [sedes, setSedes] = useState<(SedeData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchEquipos = useCallback(async () => {
        try {
            const fetchedEquipos = await getInventarioEquipos();
            setEquipos(fetchedEquipos);
        } catch (error) {
            console.error("Context fetchEquipos error:", error);
        }
    }, []);

    const fetchProducts = useCallback(async () => {
        try {
            const fetchedProducts = await getProductsForInventoryAdmin();
            setProducts(fetchedProducts);
        } catch (error) {
            console.error("Context fetchProducts error:", error);
        }
    }, []);

    const fetchMovements = useCallback(async () => {
        try {
            const fetchedMovements = await fetchMovementsFromDB();
            setMovements(fetchedMovements);
        } catch (error) {
            console.error("Context fetchMovements error:", error);
        }
    }, []);

    const fetchSedes = useCallback(async () => {
        try {
            const fetchedSedes = await getSedes();
            setSedes(fetchedSedes);
        } catch (error) {
            console.error("Context fetchSedes error:", error);
        }
    }, []);

    const fetchAllData = useCallback(async () => {
        setLoading(true);
        try {
            await Promise.all([fetchEquipos(), fetchProducts(), fetchMovements(), fetchSedes()]);
        } catch (error) {
            console.error("Error loading all inventory data:", error);
        } finally {
            setLoading(false);
        }
    }, [fetchEquipos, fetchProducts, fetchMovements, fetchSedes]);

    const addStockMovement = useCallback(async (movement: Omit<StockMovementData, 'id' | 'date'>) => {
        const product = products.find(p => p.id === movement.productId);
        if (!product) return { success: false, error: "Producto no encontrado." };
        
        const currentStock = product.stock || 0;
        const newStock = movement.type === 'in' ? currentStock + movement.quantity : currentStock - movement.quantity;
        
        if (movement.type === 'out' && newStock < 0) {
            return { success: false, error: `Stock insuficiente para ${product.nombre}.` };
        }

        const stockUpdateResult = await updateProductStockInDB(movement.productId, newStock);
        if (!stockUpdateResult.success) {
            return { success: false, error: stockUpdateResult.error };
        }
        
        const movementResult = await saveMovementToDB({ ...movement, date: new Date().toISOString() });
        if (!movementResult.success) {
            await updateProductStockInDB(movement.productId, currentStock); // Revert
            return { success: false, error: movementResult.error };
        }

        // Refresh data after successful operation
        await fetchProducts();
        await fetchMovements();
        return { success: true };
    }, [products, fetchProducts, fetchMovements]);
    
    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);

    const value = useMemo(() => ({
        equipos,
        products,
        movements,
        sedes,
        loading,
        fetchAllData,
        addStockMovement,
        refreshEquipos: fetchEquipos,
        refreshProducts: fetchProducts,
        refreshMovements: fetchMovements,
        refreshSedes: fetchSedes,
    }), [equipos, products, movements, sedes, loading, fetchAllData, addStockMovement, fetchEquipos, fetchProducts, fetchMovements, fetchSedes]);

    return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
}

export const useInventory = () => {
    const context = useContext(InventoryContext);
    if (context === undefined) {
        throw new Error('useInventory must be used within an InventoryProvider');
    }
    return context;
};
