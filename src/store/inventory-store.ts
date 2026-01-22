
"use client";

import { create } from 'zustand';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { fetchMovementsFromDB, saveMovementToDB, updateProductStockInDB } from '@/lib/services/inventory-service';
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
  fetchProducts: () => () => void; // Returns an unsubscribe function
  fetchMovements: () => Promise<void>;
  addStockMovement: (movement: Omit<StockMovementData, 'id' | 'date'> & { date?: string }) => Promise<{ success: boolean, error?: string }>;
  refreshProducts: () => void;
  refreshMovements: () => Promise<void>;
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  products: [],
  movements: [],
  loading: true,

  fetchProducts: () => {
    set({ loading: true });
    
    const collectionRef = collection(db, 'activos');
    // Removing server-side ordering to prevent potential indexing errors.
    // Sorting will be handled on the client after data is fetched.
    const q = query(collectionRef);

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const fetchedProducts = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: toISOStringOrNull(data.createdAt),
                fechaCompra: toISOStringOrNull(data.fechaCompra),
                fechaGarantia: toISOStringOrNull(data.fechaGarantia),
                ultimoLogin: toISOStringOrNull(data.ultimoLogin),
                ultimoArranque: toISOStringOrNull(data.ultimoArranque),
                ultimoEscaneo: toISOStringOrNull(data.ultimoEscaneo),
                fechaInstalacion: toISOStringOrNull(data.fechaInstalacion),
            } as InventarioEquipoData & { id: string };
        });

        // Sort products on the client side
        fetchedProducts.sort((a, b) => (a.nombreEquipo || a.nombre || '').localeCompare(b.nombreEquipo || b.nombre || ''));

        set({ products: fetchedProducts, loading: false });

    }, (error) => {
        console.error("Store fetchProducts onSnapshot error:", error);
        set({ loading: false });
    });

    return unsubscribe;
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

    // Don't need to manually update state, onSnapshot will do it.
    // But we still need to refresh movements if they are kept separate.
    await get().fetchMovements();
    return { success: true };
  },
  
  refreshProducts: () => {
    // This is now a no-op because data is real-time.
    // The listener handles updates automatically.
  },
  
  refreshMovements: async () => {
    await get().fetchMovements();
  }
}));
