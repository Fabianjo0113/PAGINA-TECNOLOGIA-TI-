"use client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Wrench } from "lucide-react";
import { InventoryProvider } from '@/contexts/inventory-context';
import StockInComponent from '@/components/inventario-admin/stock-in-component';
import ReturnsComponent from '@/components/inventario-admin/devoluciones/page';
import { PageHeader } from "@/components/page-header";

export default function DevolucionesPage() {
  return (
    <InventoryProvider>
        <ReturnsComponent />
    </InventoryProvider>
  );
}
