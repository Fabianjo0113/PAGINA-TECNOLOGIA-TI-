
"use client";

import { useState, useMemo } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { useInventory } from "@/contexts/inventory-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getMonth, getYear, startOfMonth, format } from "date-fns";
import { Package, AlertCircle, Download, ArrowDownCircle } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { InventarioProductoData } from "@/lib/schema";
import { InventoryProvider } from '@/contexts/inventory-context';

const destinations: string[] = ["todos", "pivijay", "cienaga", "el banco", "plato", "tenerife", "santa marta"];

interface SpentProduct {
    codigo: string;
    nombre: string;
    quantity: number;
}

interface ProductWithQuantity extends InventarioProductoData {
  id: string;
  quantity: number;
}

interface Report {
    mostSpentProduct: { name: string; quantity: number } | null;
    productsToReorder: ProductWithQuantity[];
    spentProducts: SpentProduct[];
}

function ReportsComponent() {
    const { movements, products, loading } = useInventory();
    const productsWithQuantity = products.map(p => ({
        ...p,
        quantity: p.stock || 0
    }));
    
    const [selectedMonth, setSelectedMonth] = useState<string>(formatMonth(new Date()));
    const [selectedDestination, setSelectedDestination] = useState<string>('todos');
    const [report, setReport] = useState<Report | null>(null);

    const availableMonths = useMemo(() => {
        const months = new Set<string>();
        movements.forEach(m => {
            const monthKey = formatMonth(new Date(m.date));
            months.add(monthKey);
        });
        return Array.from(months).sort().reverse();
    }, [movements]);

    function formatMonth(date: Date): string {
        return `${getYear(date)}-${(getMonth(date) + 1).toString().padStart(2, '0')}`;
    }

    function parseMonth(monthStr: string): Date {
        const [year, month] = monthStr.split('-').map(Number);
        return startOfMonth(new Date(year, month - 1));
    }

    const generateReport = () => {
        const reportDate = parseMonth(selectedMonth);
        const reportYear = getYear(reportDate);
        const reportMonth = getMonth(reportDate);

        const monthlyOutMovements = movements.filter(m => {
            const moveDate = new Date(m.date);
            const destinationMatch = selectedDestination === 'todos' || m.destination === selectedDestination;
            return m.type === 'out' && getYear(moveDate) === reportYear && getMonth(moveDate) === reportMonth && destinationMatch;
        });

        const spentByProduct: { [key: string]: number } = {};
        monthlyOutMovements.forEach(mov => {
            if (!spentByProduct[mov.productId]) {
                spentByProduct[mov.productId] = 0;
            }
            spentByProduct[mov.productId] += mov.quantity;
        });
        
        let mostSpentProduct: { name: string; quantity: number } | null = null;
        if (Object.keys(spentByProduct).length > 0) {
            const mostSpentId = Object.keys(spentByProduct).reduce((a, b) => spentByProduct[a] > spentByProduct[b] ? a : b);
            const product = productsWithQuantity.find(p => p.id === mostSpentId);
            if (product) {
                mostSpentProduct = {
                    name: product.name,
                    quantity: spentByProduct[mostSpentId]
                };
            }
        }
        
        const spentProducts: SpentProduct[] = Object.keys(spentByProduct).map(productId => {
            const product = productsWithQuantity.find(p => p.id === productId);
            return {
                codigo: product?.codigo || 'N/A',
                nombre: product?.name || 'Producto Desconocido',
                quantity: spentByProduct[productId],
            };
        }).sort((a,b) => b.quantity - a.quantity);


        const productsToReorder = productsWithQuantity.filter(p => (p.quantity || 0) <= 20);

        setReport({ mostSpentProduct, productsToReorder, spentProducts });
    };

    const downloadPdfReport = () => {
        const reportDate = parseMonth(selectedMonth);
        const reportYear = getYear(reportDate);
        const reportMonth = getMonth(reportDate);

        const monthlyOutMovements = movements
            .filter(m => {
                const moveDate = new Date(m.date);
                const destinationMatch = selectedDestination === 'todos' || m.destination === selectedDestination;
                return m.type === 'out' && getYear(moveDate) === reportYear && getMonth(moveDate) === reportMonth && destinationMatch;
            })
            .map(mov => {
                const product = productsWithQuantity.find(p => p.id === mov.productId);
                return {
                    ...mov,
                    productName: product?.name || 'Desconocido',
                };
            });

        if (monthlyOutMovements.length === 0) {
            alert("No hay movimientos de salida para los filtros seleccionados.");
            return;
        }
        
        const doc = new jsPDF();
        const title = selectedDestination === 'todos' 
            ? `Informe de Salidas - ${selectedMonth}` 
            : `Informe de Salidas - ${selectedMonth} (Destino: ${selectedDestination})`;
        doc.text(title, 14, 20);

        if (selectedDestination === 'todos') {
            const quantityByDestination: { [key: string]: number } = {};
            monthlyOutMovements.forEach(mov => {
                if (mov.destination) {
                    quantityByDestination[mov.destination] = (quantityByDestination[mov.destination] || 0) + mov.quantity;
                }
            });

            const topDestination = Object.keys(quantityByDestination).length > 0
                ? Object.keys(quantityByDestination).reduce((a, b) => quantityByDestination[a] > quantityByDestination[b] ? a : b)
                : "Ninguno";
        
            doc.setFontSize(12);
            doc.text(`Oficina con más envíos: ${topDestination.charAt(0).toUpperCase() + topDestination.slice(1)}`, 14, 30);
        }


        const tableColumn = ["Producto", "Cantidad", "Destino", "Área", "Fecha de Envío"];
        const tableRows: (string | number)[][] = [];

        monthlyOutMovements.forEach(mov => {
            const row = [
                mov.productName,
                mov.quantity,
                mov.destination || "N/A",
                mov.area || "N/A",
                format(new Date(mov.date), "dd/MM/yyyy"),
            ];
            tableRows.push(row);
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: selectedDestination === 'todos' ? 40 : 30,
        });

        doc.save(`informe_salidas_${selectedMonth}_${selectedDestination}.pdf`);
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Generar Informe Mensual</CardTitle>
                    <CardDescription>Selecciona un mes y un destino para generar un informe de gastos o descargar el informe de salidas.</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                     <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Selecciona un mes" />
                        </SelectTrigger>
                        <SelectContent>
                            {availableMonths.length > 0 ? (
                                availableMonths.map(month => (
                                    <SelectItem key={month} value={month}>{month}</SelectItem>
                                ))
                            ) : (
                                <SelectItem value="no-data" disabled>No hay datos</SelectItem>
                            )
                           }
                        </SelectContent>
                    </Select>
                     <Select value={selectedDestination} onValueChange={(v) => setSelectedDestination(v)}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Selecciona un destino" />
                        </SelectTrigger>
                        <SelectContent>
                            {destinations.map(dest => (
                                <SelectItem key={dest} value={dest} className="capitalize">{dest === 'todos' ? 'Todos los destinos' : dest}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button onClick={generateReport} disabled={availableMonths.length === 0}>Generar Vista Previa</Button>
                    <Button onClick={downloadPdfReport} variant="outline" disabled={availableMonths.length === 0}>
                        <Download className="mr-2 h-4 w-4" />
                        Descargar PDF
                    </Button>
                </CardContent>
            </Card>

            {report && (
                 <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-6">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Producto Más Gastado ({selectedDestination === 'todos' ? 'General' : selectedDestination})</CardTitle>
                                <Package className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                               {report.mostSpentProduct ? (
                                <>
                                    <div className="text-2xl font-bold">{report.mostSpentProduct.name}</div>
                                    <p className="text-xs text-muted-foreground">
                                        Se retiraron {report.mostSpentProduct.quantity} unidades en el mes.
                                    </p>
                                </>
                               ) : (
                                <div className="text-sm text-muted-foreground">No hubo salidas este mes.</div>
                               )}
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <AlertCircle className="h-5 w-5 text-amber-500" />
                                    Productos para Solicitar
                                </CardTitle>
                                <CardDescription>
                                    Estos productos tienen 20 unidades o menos y se recomienda comprarlos.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Código</TableHead>
                                            <TableHead>Producto</TableHead>
                                            <TableHead className="text-right">Stock Actual</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {report.productsToReorder.length > 0 ? (
                                            report.productsToReorder.map(p => (
                                                <TableRow key={p.id}>
                                                    <TableCell className="font-mono text-sm">{p.codigo}</TableCell>
                                                    <TableCell className="font-medium">{p.name}</TableCell>
                                                    <TableCell className="text-right text-red-500 font-bold">{p.quantity}</TableCell>
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={3} className="h-24 text-center">
                                                    No hay productos por debajo del nivel de stock bajo.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </div>
                    <div>
                        <Card>
                             <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <ArrowDownCircle className="h-5 w-5 text-red-500" />
                                    Resumen de Salidas del Mes
                                </CardTitle>
                                <CardDescription>
                                    Productos retirados en {selectedMonth} para {selectedDestination === 'todos' ? 'todos los destinos' : selectedDestination}.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Código</TableHead>
                                            <TableHead>Producto</TableHead>
                                            <TableHead className="text-right">Cantidad Retirada</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {report.spentProducts.length > 0 ? (
                                            report.spentProducts.map(p => (
                                                <TableRow key={p.codigo}>
                                                    <TableCell className="font-mono text-sm">{p.codigo}</TableCell>
                                                    <TableCell className="font-medium">{p.nombre}</TableCell>
                                                    <TableCell className="text-right font-medium">{p.quantity}</TableCell>
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={3} className="h-24 text-center">
                                                    No se registraron salidas para este período.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </div>
                 </div>
            )}
        </div>
    );
}

export default function ReportsPage() {
    return (
        <InventoryProvider>
            <ReportsComponent />
        </InventoryProvider>
    );
}
