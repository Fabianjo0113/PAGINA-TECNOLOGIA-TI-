
"use client";

import { useInventory } from "@/contexts/inventory-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { PlusCircle, CalendarIcon, ArrowDown, Search, PackagePlus } from "lucide-react";
import { useState, useMemo } from "react";
import { format } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { InventarioProductoForm } from "@/components/inventario-producto-form";
import type { InventarioProductoData } from "@/lib/schema";
import { saveInventarioProducto } from "@/lib/actions";

interface StockInData {
    quantity: number;
    supplier: string;
    date: Date | undefined;
}

function StockInComponent() {
    const { productsWithQuantity, addStockMovement, movements, refreshProducts } = useInventory();
    const [stockInData, setStockInData] = useState<{ [key: string]: StockInData }>({});
    const [searchTerm, setSearchTerm] = useState("");
    const { toast } = useToast();
    const [isNewProductModalOpen, setIsNewProductModalOpen] = useState(false);
    const [isSavingNewProduct, setIsSavingNewProduct] = useState(false);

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
        const supplier = data.supplier || '';
        const date = data.date;

        if (quantity <= 0) {
            toast({ variant: "destructive", title: "Cantidad Inválida" });
            return;
        }
        if (!supplier.trim()) {
            toast({ variant: "destructive", title: "Proveedor Requerido" });
            return;
        }
        if (!date) {
            toast({ variant: "destructive", title: "Fecha Requerida" });
            return;
        }

        addStockMovement({
            productId: product.id,
            type: 'in',
            quantity,
            supplier,
            date: date.toISOString(),
        });
        
        toast({
            title: "Stock Añadido",
            description: `${quantity} unidad(es) de "${product.nombre}" añadida(s).`,
        });

        setStockInData(prev => ({
            ...prev,
            [productId]: { quantity: 0, supplier: '', date: undefined },
        }));
    };

    const handleSaveNewProduct = async (data: InventarioProductoData) => {
        setIsSavingNewProduct(true);
        const result = await saveInventarioProducto(data);
        if (result.id) {
            toast({ title: "Producto Registrado", description: `${data.nombre} ha sido añadido.` });
            setIsNewProductModalOpen(false);
            refreshProducts(); // Refresh the product list
        } else {
            toast({ title: "Error", description: result.error || "No se pudo registrar el producto", variant: "destructive" });
        }
        setIsSavingNewProduct(false);
    };

    const stockInMovements = useMemo(() => 
        (movements || [])
            .filter(m => m.type === 'in')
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
            product.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (product.codigo || '').toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [productsWithQuantity, searchTerm]);


    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Registrar Entrada de Stock</CardTitle>
                            <CardDescription>Añade nuevas unidades a tus productos.</CardDescription>
                        </div>
                        <Dialog open={isNewProductModalOpen} onOpenChange={setIsNewProductModalOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline"><PackagePlus className="mr-2 h-4 w-4"/>Añadir Producto</Button>
                            </DialogTrigger>
                             <DialogContent className="max-w-2xl">
                                <DialogHeader>
                                <DialogTitle>Registrar Nuevo Producto</DialogTitle>
                                <DialogDescription>
                                    Crea un nuevo producto que no existe en el inventario.
                                </DialogDescription>
                                </DialogHeader>
                                <div className="max-h-[70vh] overflow-y-auto p-1">
                                    <InventarioProductoForm onSubmit={handleSaveNewProduct} isLoading={isSavingNewProduct} />
                                </div>
                            </DialogContent>
                        </Dialog>
                    </div>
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
                                <TableHead className="w-[15%]">Código</TableHead>
                                <TableHead className="w-[20%]">Producto</TableHead>
                                <TableHead>Categoría</TableHead>
                                <TableHead className="w-[150px]">Cantidad</TableHead>
                                <TableHead>Proveedor</TableHead>
                                <TableHead>Fecha</TableHead>
                                <TableHead className="w-[120px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredProducts.map(product => (
                                <TableRow key={product.id}>
                                    <TableCell className="font-mono text-sm">{product.codigo}</TableCell>
                                    <TableCell className="font-medium">{product.nombre}</TableCell>
                                    <TableCell>
                                        <Badge variant={product.categoria === 'oficina' ? 'default' : 'secondary'}>
                                        {product.categoria}
                                        </Badge>
                                    </TableCell>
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
                                        <Input
                                            type="text"
                                            value={stockInData[product.id]?.supplier || ""}
                                            onChange={(e) => handleDataChange(product.id, 'supplier', e.target.value)}
                                            placeholder="Nombre del proveedor"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant={"outline"}
                                                    className={cn("w-full justify-start text-left font-normal", !stockInData[product.id]?.date && "text-muted-foreground")}
                                                >
                                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                                    {stockInData[product.id]?.date ? (
                                                        format(stockInData[product.id]!.date!, "PPP")
                                                    ) : (
                                                        <span>Elige una fecha</span>
                                                    )}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0">
                                                <Calendar
                                                    mode="single"
                                                    selected={stockInData[product.id]?.date}
                                                    onSelect={(d) => handleDataChange(product.id, 'date', d)}
                                                    initialFocus
                                                />
                                            </PopoverContent>
                                        </Popover>
                                    </TableCell>
                                    <TableCell>
                                        <Button size="sm" onClick={() => handleAddStock(product.id)}>
                                            <PlusCircle className="mr-2 h-4 w-4" />
                                            Añadir
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                             {filteredProducts.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center">
                                        No se encontraron productos.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Card>
                 <CardHeader>
                    <CardTitle>Historial de Entradas</CardTitle>
                    <CardDescription>Lista de todos los movimientos de entrada de stock.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Fecha</TableHead>
                                <TableHead>Producto</TableHead>
                                <TableHead>Proveedor</TableHead>
                                <TableHead className="text-right">Cantidad</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {stockInMovements.length > 0 ? (
                                stockInMovements.map(mov => (
                                <TableRow key={mov.id}>
                                    <TableCell>{format(new Date(mov.date), "dd/MM/yyyy")}</TableCell>
                                    <TableCell className="font-medium">{mov.productName}</TableCell>
                                    <TableCell>{mov.supplier}</TableCell>
                                    <TableCell className="text-right">
                                        <Badge variant="secondary" className="text-emerald-500">+{mov.quantity}</Badge>
                                    </TableCell>
                                </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        No hay movimientos de entrada registrados.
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

export default function StockInPage() {
    return (
        <StockInComponent />
    )
}

    