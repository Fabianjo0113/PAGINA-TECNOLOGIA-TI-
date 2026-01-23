
"use client";

import { create } from 'zustand';
import { db } from '@/lib/firebase';
import { collection, query, getDocs, Timestamp } from 'firebase/firestore';
import { fetchMovementsFromDB, saveMovementToDB, updateProductStockInDB } from '@/lib/services/inventory-service';
import { getInventarioEquipos } from '@/lib/actions/inventory'; // Import the action
import type { InventarioEquipoData, StockMovementData } from '@/lib/schema';

// Helper function to serialize dates
const toISOStringOrNull = (date: any): string | null => {
    if (!date) return null;
    if (date instanceof Timestamp) return date.toDate().toISOString();
    if (date instanceof Date) return date.toISOString();
    if (typeof date === 'string' || typeof date === 'number') {
        const d = new Date(date);
        if (!isNaN(d.getTime())) return d.toISOString();
    }
    return null;
};

interface InventoryState {
  products: (InventarioEquipoData & { id: string })[];
  movements: StockMovementData[];
  loading: boolean;
  fetchProducts: () => Promise<void>;
  fetchMovements: () => Promise<void>;
  addStockMovement: (movement: Omit<StockMovementData, 'id' | 'date'> & { date?: string }) => Promise<{ success: boolean, error?: string }>;
  refreshProducts: () => Promise<void>;
  refreshMovements: () => Promise<void>;
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  products: [],
  movements: [],
  loading: true,

  fetchProducts: async () => {
    set({ loading: true });
    try {
        const fetchedProducts = await getInventarioEquipos();
        set({ products: fetchedProducts, loading: false });
    } catch (error) {
        console.error("Store fetchProducts error:", error);
        set({ products: [], loading: false });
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
  
  refreshProducts: async () => {
    await get().fetchProducts();
  },
  
  refreshMovements: async () => {
    await get().fetchMovements();
  }
}));
