
"use client";

import { useInventory } from "@/contexts/inventory-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { MinusCircle, CalendarIcon, Search } from "lucide-react";
import { useState, useMemo } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Destination, SantaMartaArea } from '@/lib/schema';

const destinations: Destination[] = ["pivijay", "cienaga", "el banco", "plato", "tenerife", "santa marta"];
const santaMartaAreas: SantaMartaArea[] = ["atencion al usuario", "revisoria de factura", "administrativa"];

interface StockOutData {
    quantity: number;
    destination: Destination | '';
    area: SantaMartaArea | '';
    date: Date | undefined;
}

function StockOutComponent() {
    const { productsWithQuantity, addStockMovement, movements } = useInventory();
    const [stockOutData, setStockOutData] = useState<{ [key: string]: StockOutData }>({});
    const [searchTerm, setSearchTerm] = useState("");
    const { toast } = useToast();

    const handleDataChange = (productId: string, field: keyof StockOutData, value: any) => {
        setStockOutData(prev => {
            const updatedProductData = {
                ...prev[productId],
                [field]: value,
            };
            // Reset area if destination is not Santa Marta
            if (field === 'destination' && value !== 'santa marta') {
                updatedProductData.area = '';
            }
            return {
                ...prev,
                [productId]: updatedProductData,
            }
        });
    };

    const handleRemoveStock = (productId: string) => {
        const product = productsWithQuantity.find(p => p.id === productId);
        if (!product) return;

        const data = stockOutData[productId] || {};
        const quantity = Number(data.quantity) || 0;
        const destination = data.destination || '';
        const area = data.area || '';
        const date = data.date;

        if (quantity <= 0) {
            toast({ variant: "destructive", title: "Cantidad Inválida" });
            return;
        }
        if (quantity > product.quantity) {
            toast({ variant: "destructive", title: "Stock Insuficiente" });
            return;
        }
        if (!destination) {
            toast({ variant: "destructive", title: "Destino Requerido" });
            return;
        }
         if (destination === 'santa marta' && !area) {
            toast({ variant: "destructive", title: "Área Requerida para Santa Marta" });
            return;
        }
        if (!date) {
            toast({ variant: "destructive", title: "Fecha Requerida" });
            return;
        }

        addStockMovement({
            productId: product.id,
            type: 'out',
            quantity,
            destination,
            area: destination === 'santa marta' ? area as SantaMartaArea : undefined,
            date: date.toISOString(),
        });
        
        toast({
            title: "Stock Retirado",
            description: `${quantity} unidad(es) de "${product.nombre}" retirada(s).`,
        });

        // Reset fields
        setStockOutData(prev => ({
            ...prev,
            [productId]: { quantity: 0, destination: '', area: '', date: undefined },
        }));
    };
    
    const stockOutMovements = useMemo(() => 
        (movements || [])
            .filter(m => m.type === 'out')
            .map(m => {
                const product = productsWithQuantity.find(p => p.id === m.productId);
                return {
                    ...m,
                    productName: product?.nombre || 'Producto no encontrado'
                }
            })
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    , [movements, productsWithQuantity]);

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
                    <CardTitle>Salida de Stock</CardTitle>
                    <CardDescription>Retira unidades de tus productos.</CardDescription>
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
                                <TableHead>Código</TableHead>
                                <TableHead>Producto</TableHead>
                                <TableHead>Stock Actual</TableHead>
                                <TableHead className="w-[150px]">Cantidad</TableHead>
                                <TableHead>Destino</TableHead>
                                <TableHead>Área</TableHead>
                                <TableHead>Fecha</TableHead>
                                <TableHead className="w-[120px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredProducts.map(product => (
                                <TableRow key={product.id}>
                                    <TableCell className="font-mono text-sm">{product.codigo}</TableCell>
                                    <TableCell className="font-medium">{product.nombre}</TableCell>
                                    <TableCell>{product.quantity}</TableCell>
                                    <TableCell>
                                        <Input
                                            type="number"
                                            min="0"
                                            value={stockOutData[product.id]?.quantity || ""}
                                            onChange={(e) => handleDataChange(product.id, 'quantity', e.target.value)}
                                            placeholder="0"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Select
                                            value={stockOutData[product.id]?.destination || ""}
                                            onValueChange={(value) => handleDataChange(product.id, 'destination', value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Selecciona un destino" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {destinations.map(dest => (
                                                    <SelectItem key={dest} value={dest} className="capitalize">{dest}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </TableCell>
                                    <TableCell>
                                         {stockOutData[product.id]?.destination === 'santa marta' && (
                                            <Select
                                                value={stockOutData[product.id]?.area || ""}
                                                onValueChange={(value) => handleDataChange(product.id, 'area', value)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Selecciona un área" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {santaMartaAreas.map(area => (
                                                        <SelectItem key={area} value={area} className="capitalize">{area}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant={"outline"}
                                                    className={cn("w-full justify-start text-left font-normal", !stockOutData[product.id]?.date && "text-muted-foreground")}
                                                >
                                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                                    {stockOutData[product.id]?.date ? (
                                                        format(stockOutData[product.id]!.date!, "PPP")
                                                    ) : (
                                                        <span>Elige una fecha</span>
                                                    )}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0">
                                                <Calendar
                                                    mode="single"
                                                    selected={stockOutData[product.id]?.date}
                                                    onSelect={(d) => handleDataChange(product.id, 'date', d)}
                                                    initialFocus
                                                />
                                            </PopoverContent>
                                        </Popover>
                                    </TableCell>
                                    <TableCell>
                                        <Button size="sm" variant="destructive" onClick={() => handleRemoveStock(product.id)}>
                                            <MinusCircle className="mr-2 h-4 w-4" />
                                            Retirar
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Historial de Salidas</CardTitle>
                    <CardDescription>Lista de todos los movimientos de salida de stock.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Fecha</TableHead>
                                <TableHead>Producto</TableHead>
                                <TableHead>Destino</TableHead>
                                <TableHead>Área</TableHead>
                                <TableHead className="text-right">Cantidad</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                             {stockOutMovements.length > 0 ? (
                                stockOutMovements.map(mov => (
                                <TableRow key={mov.id}>
                                    <TableCell>{format(new Date(mov.date), "dd/MM/yyyy")}</TableCell>
                                    <TableCell className="font-medium">{mov.productName}</TableCell>
                                    <TableCell className="capitalize">{mov.destination}</TableCell>
                                    <TableCell className="capitalize">{mov.area || 'N/A'}</TableCell>
                                    <TableCell className="text-right">
                                        <Badge variant="destructive">-{mov.quantity}</Badge>
                                    </TableCell>
                                </TableRow>
                                ))
                             ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No hay movimientos de salida registrados.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

export default function StockOutPage() {
    return <StockOutComponent />;
}

    