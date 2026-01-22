
"use client";

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { getProducts } from '@/lib/actions/elab-products';
import { getOrders } from '@/lib/actions/elab-orders';
import type { ProductData, OrderData } from '@/lib/schema';

interface ElabInventoryContextType {
  products: (ProductData & { id: string })[];
  orders: (OrderData & { id: string })[];
  loading: boolean;
  refreshAll: () => Promise<void>;
}

const ElabInventoryContext = createContext<ElabInventoryContextType | undefined>(undefined);

export function ElabInventoryProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
  const [orders, setOrders] = useState<(OrderData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [productsData, ordersData] = await Promise.all([
        getProducts(),
        getOrders()
      ]);
      // Filter out products that are not part of the main inventory
      const filteredProducts = productsData.filter(p => p.origen === 'Compra' || p.origen === 'Laboratorio');
      setProducts(filteredProducts);
      setOrders(ordersData);
    } catch (error) {
      console.error("Failed to fetch e-lab inventory data:", error);
    } finally {
        setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const value = {
    products,
    orders,
    loading,
    refreshAll: fetchAllData,
  };

  return (
    <ElabInventoryContext.Provider value={value}>
      {children}
    </ElabInventoryContext.Provider>
  );
}

export function useElabInventory() {
  const context = useContext(ElabInventoryContext);
  if (context === undefined) {
    throw new Error('useElabInventory must be used within an ElabInventoryProvider');
  }
  return context;
}

  