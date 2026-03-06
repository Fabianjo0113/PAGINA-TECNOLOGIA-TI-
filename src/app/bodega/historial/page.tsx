
"use client";

import { useEffect, useState, useMemo } from 'react';
import { getBodegaMovements, getBodegaItems } from '@/lib/actions/bodega';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowDown, ArrowUp, Loader2 } from 'lucide-react';
import Link from 'next/link';
import type { StockMovementData, BodegaItemData } from '@/lib/schema';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { formatCurrency } from '@/lib/utils';

function HistorialBodegaPageComponent() {
  const [movements, setMovements] = useState<(StockMovementData & { id: string })[]>([]);
  const [items, setItems] = useState<(BodegaItemData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  const itemMap = useMemo(() => {
    return new Map(items.map(item => [item.id, item.nombre]));
  }, [items]);

  useEffect(() => {
    async function fetchData() {
        setLoading(true);
        const [movementsData, itemsData] = await Promise.all([
            getBodegaMovements(),
            getBodegaItems({ isAdmin: true, userRegional: 'todos' }) // Fetch all items to map names
        ]);
        setMovements(movementsData);
        setItems(itemsData);
        setLoading(false);
    }
    fetchData();
  }, []);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Historial de Movimientos de Bodega"
        description="Consulta todas las entradas y salidas del inventario administrativo."
      />
      
      <Card>
        <CardContent className="p-0">
          <div className="table-responsive">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Cantidad</TableHead>
                  <TableHead>Detalles</TableHead>
                  <TableHead className="text-right">Valor Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="h-24 text-center"><Loader2 className="animate-spin h-8 w-8 mx-auto" /></TableCell></TableRow>
                ) : movements.length > 0 ? (
                  movements.map((mov) => (
                    <TableRow key={mov.id}>
                      <TableCell>{mov.date ? format(new Date(mov.date as string), 'dd/MM/yyyy HH:mm') : 'N/A'}</TableCell>
                      <TableCell className="font-medium">{itemMap.get(mov.productId) || 'Producto Desconocido'}</TableCell>
                      <TableCell>
                        <Badge variant={mov.type === 'in' ? 'default' : 'secondary'} className={cn(mov.type === 'in' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800')}>
                          {mov.type === 'in' ? <ArrowUp className="mr-1 h-3 w-3" /> : <ArrowDown className="mr-1 h-3 w-3" />}
                          {mov.type === 'in' ? 'Entrada' : 'Salida'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-bold">{mov.quantity}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {mov.type === 'in' && mov.supplier ? (
                          <>
                            <div><strong>Proveedor:</strong> {mov.supplier}</div>
                            {mov.numeroFactura && <div><strong>Factura:</strong> {mov.numeroFactura}</div>}
                          </>
                        ) : mov.observaciones }
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {mov.type === 'in' ? 
                          formatCurrency((mov.precioCompra || 0) * mov.quantity) : 
                          formatCurrency(mov.valorTotal || 0)
                        }
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">No se encontraron movimientos.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function HistorialBodegaPage() {
    return (
        <AppShell>
            <HistorialBodegaPageComponent />
        </AppShell>
    )
}
