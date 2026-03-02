
"use client";

import { create } from 'zustand';
import React, { type ReactNode, createContext, useContext, useEffect } from 'react';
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

const useInventoryStore = create<InventoryState>((set, get) => ({
  equipos: [],
  products: [],
  movements: [],
  sedes: [],
  loading: true,

  fetchEquipos: async () => {
    try {
      const fetchedEquipos = await getInventarioEquipos();
      set({ equipos: fetchedEquipos });
    } catch (error) {
      console.error("Store fetchEquipos error:", error);
      set({ equipos: [] });
    }
  },

  fetchProducts: async () => {
    try {
      const fetchedProducts = await getProductsForInventoryAdmin();
      set({ products: fetchedProducts });
    } catch (error) {
      console.error("Store fetchProducts (spare parts) error:", error);
      set({ products: [] });
    }
  },

  fetchMovements: async () => {
    try {
      const fetchedMovements = await fetchMovementsFromDB();
      set({ movements: fetchedMovements });
    } catch (error) {
      console.error("Store fetchMovements error:", error);
    }
  },
  
  fetchSedes: async () => {
    try {
      const fetchedSedes = await getSedes();
      set({ sedes: fetchedSedes });
    } catch (error) {
      console.error("Store fetchSedes error:", error);
    }
  },

  fetchAllData: async () => {
    set({ loading: true });
    try {
      await Promise.all([
        get().fetchEquipos(),
        get().fetchProducts(),
        get().fetchMovements(),
        get().fetchSedes(),
      ]);
    } catch (error) {
      console.error("Error loading all inventory data:", error);
    } finally {
      set({ loading: false });
    }
  },
  
  addStockMovement: async (movement) => {
    const product = get().products.find(p => p.id === movement.productId);
    if (!product) return { success: false, error: "Producto no encontrado." };
    const currentStock = product.stock || 0;
    const newStock = movement.type === 'in' ? currentStock + movement.quantity : currentStock - movement.quantity;
    
    if (newStock < 0) {
      return { success: false, error: `Stock insuficiente para ${product.nombre}.` };
    }

    const stockUpdateResult = await updateProductStockInDB(movement.productId, newStock);
    if (!stockUpdateResult.success) {
      return { success: false, error: stockUpdateResult.error };
    }

    const movementResult = await saveMovementToDB({
      ...movement,
      date: movement.date || new Date().toISOString()
    });

    if (!movementResult.success) {
      // Revert stock change if movement saving fails
      await updateProductStockInDB(movement.productId, currentStock);
      return { success: false, error: movementResult.error };
    }

    await get().fetchProducts();
    await get().fetchMovements();
    return { success: true };
  },

  refreshEquipos: async () => get().fetchEquipos(),
  refreshProducts: async () => get().fetchProducts(),
  refreshMovements: async () => get().fetchMovements(),
  refreshSedes: async () => get().fetchSedes(),
}));

const InventoryContext = createContext<InventoryState | undefined>(undefined);

export const InventoryProvider = ({ children }: { children: ReactNode }) => {
    const store = useInventoryStore();
    useEffect(() => {
        store.fetchAllData();
    }, [store.fetchAllData]);
    return <InventoryContext.Provider value={store}>{children}</InventoryContext.Provider>;
}

export const useInventory = () => {
    const context = useContext(InventoryContext);
    if (context === undefined) {
        throw new Error('useInventory must be used within an InventoryProvider');
    }
    return context;
};
