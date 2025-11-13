"use client";
import React from 'react';
import { InventoryProvider } from '@/contexts/inventory-context';
import ReturnsComponent from '@/components/inventario-admin/devoluciones-component';

export default function DevolucionesPage() {
  return (
    <InventoryProvider>
        <ReturnsComponent />
    </InventoryProvider>
  );
}
