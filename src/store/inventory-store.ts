
"use client";

import { create } from 'zustand';
import { type InventarioEquipoData, type StockMovementData } from '@/lib/schema';
import { 
  fetchInventoryFromDB, 
  fetchMovementsFromDB, 
  updateProductStockInDB, 
  saveMovementToDB, 
  batchUpdateStockInDB 
} from '@/lib/services/inventory-service';
import { revalidatePath } from 'next/cache';

interface InventoryState {
  products: (InventarioEquipoData & { id: string })[];
  movements: StockMovementData[];
  loading: boolean;
  fetchProducts: () => Promise<void>;
  fetchMovements: () => Promise<void>;
  addStockMovement: (movement: Omit<StockMovementData, 'id' | 'date'> & { date?: string }) => Promise<{ success: boolean, error?: string }>;
  importMovements: (movements: Omit<StockMovementData, 'id'>[]) => Promise<{ success: boolean, error?: string }>;
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  products: [],
  movements: [],
  loading: true,

  fetchProducts: async () => {
    // console.log("Zustand: Fetching products...");
    set({ loading: true });
    try {
      const products = await fetchInventoryFromDB();
      set({ products, loading: false });
      // console.log("Zustand: Products fetched.", products.length);
    } catch (error) {
      console.error("Zustand fetchProducts error:", error);
      set({ loading: false });
    }
  },

  fetchMovements: async () => {
    // console.log("Zustand: Fetching movements...");
    try {
      const movements = await fetchMovementsFromDB();
      set({ movements });
      // console.log("Zustand: Movements fetched.", movements.length);
    } catch (error) {
      console.error("Zustand fetchMovements error:", error);
    }
  },

  addStockMovement: async (movement) => {
    const { products, fetchProducts, fetchMovements } = get();
    const product = products.find(p => p.id === movement.productId);

    if (!product) {
      return { success: false, error: "Producto no encontrado." };
    }

    const currentStock = product.stock || 0;
    let newStock;

    if (movement.type === 'in') {
      newStock = currentStock + movement.quantity;
    } else {
      if (currentStock < movement.quantity) {
        return { success: false, error: `Stock insuficiente para ${product.nombre}.` };
      }
      newStock = currentStock - movement.quantity;
    }

    const stockUpdateResult = await updateProductStockInDB(movement.productId, newStock);

    if (stockUpdateResult.success) {
      const movementToSave = { ...movement, date: new Date().toISOString() };
      const movementResult = await saveMovementToDB(movementToSave); 

      if(movementResult.success) {
        await fetchProducts();
        await fetchMovements();
        return { success: true };
      } else {
         // Revert stock change if movement save fails
         await updateProductStockInDB(movement.productId, currentStock);
         return { success: false, error: movementResult.error };
      }
    } else {
      return { success: false, error: stockUpdateResult.error };
    }
  },

  importMovements: async (movementsToImport) => {
    const { products, fetchProducts, fetchMovements } = get();
    const productMap = new Map(products.map(p => [p.id, p]));
    const stockUpdates: { productId: string, newStock: number }[] = [];
    const movementRecords: Omit<StockMovementData, 'id'>[] = [];

    for (const mov of movementsToImport) {
        const product = productMap.get(mov.productId);
        if (!product) continue;

        const currentStock = product.stock || 0;
        let newStock;
        if(mov.type === 'in') {
            newStock = currentStock + mov.quantity;
        } else {
            if (currentStock < mov.quantity) {
                return { success: false, error: `Stock insuficiente para importación de ${product.nombre}` };
            }
            newStock = currentStock - mov.quantity;
        }
        product.stock = newStock; // Update local copy for subsequent checks in loop
        stockUpdates.push({ productId: mov.productId, newStock });
        movementRecords.push({ ...mov, date: new Date().toISOString() });
    }
    
    // Batch update stock
    const batchStockResult = await batchUpdateStockInDB(stockUpdates);
    if (!batchStockResult.success) {
      return { success: false, error: "Error al actualizar el stock en lote." };
    }
    
    // Batch save movements
    for (const record of movementRecords) {
        await saveMovementToDB(record);
    }
    
    await fetchProducts(); // Refresh products with updated stock
    await fetchMovements(); // Refresh movements
    
    return { success: true };
  },
}));

// Function to initialize the store on the client
export const initializeInventoryStore = () => {
  useInventoryStore.getState().fetchProducts();
  useInventoryStore.getState().fetchMovements();
};
