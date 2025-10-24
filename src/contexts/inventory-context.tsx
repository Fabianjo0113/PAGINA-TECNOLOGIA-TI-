
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from 'react';
import { getProducts, updateProduct, saveProduct as saveElabProduct } from '@/lib/actions'; // Use actions from e-lab
import type { ProductData, StockMovementData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";

export interface ProductWithQuantity extends ProductData {
    id: string;
    quantity: number;
}

interface InventoryContextType {
  products: (ProductData & { id: string })[];
  productsWithQuantity: ProductWithQuantity[];
  movements: StockMovementData[];
  loading: boolean;
  addStockMovement: (movement: Omit<StockMovementData, 'id'>) => void;
  refreshProducts: () => void;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
  const [movements, setMovements] = useState<StockMovementData[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const fetchedProducts = await getProducts(); // This now correctly gets products from e-lab
      setProducts(fetchedProducts);
    } catch (error) {
      console.error("Failed to fetch inventory products:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    try {
      const storedMovements = localStorage.getItem('stockMovements');
      if (storedMovements) {
        setMovements(JSON.parse(storedMovements));
      }
    } catch (e) {
      console.error("Could not parse stock movements from local storage", e);
    }
  }, [fetchProducts]);

  useEffect(() => {
    try {
      localStorage.setItem('stockMovements', JSON.stringify(movements));
    } catch (e) {
        console.error("Could not save stock movements to local storage", e);
    }
  }, [movements]);
  
  const addStockMovement = async (movement: Omit<StockMovementData, 'id'>) => {
    const newMovement: StockMovementData = {
        ...movement,
        id: new Date().toISOString() + Math.random(),
    };
    
    // Optimistic UI update
    setMovements(prev => [...prev, newMovement]);

    // Update backend stock
    const product = products.find(p => p.id === movement.productId);
    if (product) {
        const newStock = (product.stock || 0) + (movement.type === 'in' ? movement.quantity : -movement.quantity);
        const result = await updateProduct(product.id, { ...product, stock: newStock });
        if (result.success) {
            // Refresh products from server to ensure consistency
            await fetchProducts();
        } else {
            // Revert optimistic update on failure
            setMovements(prev => prev.filter(m => m.id !== newMovement.id));
            toast({
                title: 'Error de Sincronización',
                description: 'No se pudo actualizar el stock en el servidor.',
                variant: 'destructive',
            });
        }
    }
  };

  const productsWithQuantity = useMemo((): ProductWithQuantity[] => {
    return products.map(p => ({
        ...p,
        quantity: p.stock ?? 0, // Now directly using stock from the product data
    }));
  }, [products]);


  const value = {
    products,
    productsWithQuantity,
    movements,
    loading,
    addStockMovement,
    refreshProducts: fetchProducts,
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
