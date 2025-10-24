"use client";

import { useInventory } from "@/contexts/inventory-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { PlusCircle, Search, Recycle } from "lucide-react";
import { useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

interface StockInData {
    quantity: number;
    observaciones: string;
}

function SalvageStockComponent() {
    const { productsWithQuantity, addStockMovement, movements } = useInventory();
    const [stockInData, setStockInData] = useState<{ [key: string]: StockInData }>({});
    const [searchTerm, setSearchTerm] = useState("");
    const { toast } = useToast();

    const handleDataChange = (productId: string, field: keyof StockInData, value: any) => {
        setStockInData(prev => ({
            ...prev,
            [productId]: {
                ...prev[productId],
                [field]: value,
            },
        }));
    };

    const handleAddStock = (productId: string) => {
        const product = productsWithQuantity.find(p => p.id === productId);
        if (!product) return;

        const data = stockInData[productId] || {};
        const quantity = Number(data.quantity) || 0;
        const observaciones = data.observaciones || 'Repuesto recuperado de laboratorio.';

        if (quantity <= 0) {
            toast({ variant: "destructive", title: "Cantidad Inválida", description: "La cantidad a añadir debe ser mayor que cero." });
            return;
        }

        addStockMovement({
            productId: product.id,
            type: 'in',
            quantity,
            observaciones,
            supplier: 'Laboratorio (Recuperado)', // Special supplier for salvaged parts
            date: new Date().toISOString(),
        });
        
        toast({
            title: "Stock Añadido",
            description: `${quantity} unidad(es) de "${product.nombre}" recuperada(s) y añadida(s) al inventario.`,
        });

        // Reset fields for that product
        setStockInData(prev => ({
            ...prev,
            [productId]: { quantity: 0, observaciones: '' },
        }));
    };
    
    const filteredProducts = useMemo(() => {
        if (!productsWithQuantity) return [];
        return productsWithQuantity.filter(product =>
            (product.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (product.codigo || '').toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [productsWithQuantity, searchTerm]);

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>Registro de Repuestos Recuperados</CardTitle>
                    <CardDescription>Añade al inventario las piezas y componentes recuperados de equipos dañados en el laboratorio.</CardDescription>
                    <div className="relative pt-2">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="text"
                            placeholder="Buscar por código o nombre de producto..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-8 w-full"
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Producto</TableHead>
                                <TableHead>Stock Actual</TableHead>
                                <TableHead className="w-[120px]">Cantidad a Añadir</TableHead>
                                <TableHead>Observaciones</TableHead>
                                <TableHead className="w-[120px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredProducts.map(product => (
                                <TableRow key={product.id}>
                                    <TableCell className="font-medium">{product.nombre} <span className="text-xs text-muted-foreground">{product.codigo}</span></TableCell>
                                    <TableCell><Badge variant="outline">{product.quantity}</Badge></TableCell>
                                    <TableCell>
                                        <Input
                                            type="number"
                                            min="0"
                                            value={stockInData[product.id]?.quantity || ""}
                                            onChange={(e) => handleDataChange(product.id, 'quantity', e.target.value)}
                                            placeholder="0"
                                        />
                                    </TableCell>
                                    <TableCell>
                                         <Textarea
                                            value={stockInData[product.id]?.observaciones || ""}
                                            onChange={(e) => handleDataChange(product.id, 'observaciones', e.target.value)}
                                            placeholder="Origen del repuesto..."
                                            rows={1}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Button size="sm" variant="secondary" onClick={() => handleAddStock(product.id)}>
                                            <Recycle className="mr-2 h-4 w-4" />
                                            Recuperar
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

export default function SalvageStockPage() {
    return <SalvageStockComponent />;
}
