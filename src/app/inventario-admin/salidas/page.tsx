
"use client";

import { useInventory, InventoryProvider } from "@/contexts/inventory-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { PlusCircle, Search, ArrowRightCircle, Loader2, X, Info } from "lucide-react";
import { useState, useMemo } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import type { ProductData } from "@/lib/schema";

interface StockOutItem {
    productId: string;
    productName: string;
    productCode?: string;
    quantity: number;
}

interface ProductWithQuantity extends ProductData {
  id: string;
  quantity: number;
}

function StockOutComponent() {
    const { products, addStockMovement, movements } = useInventory();
    const { toast } = useToast();
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [stockOutItems, setStockOutItems] = useState<StockOutItem[]>([]);
    const [productSearchTerm, setProductSearchTerm] = useState('');
    const [destination, setDestination] = useState('');
    const [technicianName, setTechnicianName] = useState('');

    const stockOutMovements = useMemo(() => 
        (movements || [])
            .filter(m => m.type === 'out' && !m.observaciones?.startsWith('Devolución a proveedor'))
            .map(m => ({ ...m, productName: products.find(p => p.id === m.productId)?.name || 'Producto no encontrado' }))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        [movements, products]
    );
    
    const handleAddProductToStockOut = (product: ProductWithQuantity) => {
        if (product.stock <= 0) {
            toast({ title: 'Sin Stock', description: 'No puedes dar salida a un producto sin stock.', variant: 'destructive'});
            return;
        }
        setStockOutItems(prev => {
            const existingItemIndex = prev.findIndex(item => item.productId === product.id);
            if (existingItemIndex > -1) {
                const updatedItems = [...prev];
                if (updatedItems[existingItemIndex].quantity < product.stock) {
                    updatedItems[existingItemIndex].quantity += 1;
                } else {
                     toast({ title: 'Stock Máximo', description: 'No puedes dar de salida más unidades de las que hay en stock.', variant: 'destructive'});
                }
                return updatedItems;
            } else {
                return [...prev, {
                    productId: product.id,
                    productName: product.name,
                    productCode: product.codigo,
                    quantity: 1,
                }];
            }
        });
    };

    const handleFinalizeStockOut = () => {
        if (!destination.trim() || !technicianName.trim()) {
            toast({ title: 'Información incompleta', description: 'Por favor, especifica el destino y el técnico responsable.', variant: 'destructive' });
            return;
        }
        if (stockOutItems.length === 0) {
            toast({ title: 'Sin productos', description: 'Agrega al menos un producto a la salida.', variant: 'destructive' });
            return;
        }

        stockOutItems.forEach(item => {
            const product = products.find(p => p.id === item.productId);
            if (!product || item.quantity > product.stock) {
                toast({ title: 'Stock insuficiente', description: `No hay suficiente stock para ${item.productName}.`, variant: 'destructive' });
                return;
            }

            addStockMovement({
                productId: item.productId,
                type: 'out',
                quantity: item.quantity,
                observaciones: `Salida para reparación. Destino: ${destination}. Técnico: ${technicianName}`,
                destination: destination as any,
                date: new Date().toISOString(),
            });
        });
        
        toast({ title: "Salida Registrada", description: `Se ha registrado la salida de ${stockOutItems.length} tipo(s) de producto(s).` });
        
        setIsModalOpen(false);
        setStockOutItems([]);
        setProductSearchTerm('');
        setDestination('');
        setTechnicianName('');
    };
    
    const filteredProductsForSearch = useMemo(() => {
        if (!productSearchTerm) return products;
        return products.filter(product =>
            (product.name || '').toLowerCase().includes(productSearchTerm.toLowerCase()) ||
            (product.codigo || '').toLowerCase().includes(productSearchTerm.toLowerCase())
        );
    }, [products, productSearchTerm]);

    return (
        <div className="space-y-8">
             <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight">Salida de Repuestos</h1>
                     <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Info className="h-5 w-5 text-muted-foreground" />
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Salida de Repuestos</DialogTitle>
                                <DialogDescription>
                                    Registra la salida de repuestos del inventario para ser utilizados en reparaciones, asignándolos a un destino y un técnico responsable.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter><DialogClose asChild><Button type="button">Cerrar</Button></DialogClose></DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
                 <Dialog open={isModalOpen} onOpenChange={(isOpen) => {
                    if(!isOpen) {
                        setStockOutItems([]);
                        setProductSearchTerm('');
                        setDestination('');
                        setTechnicianName('');
                    }
                    setIsModalOpen(isOpen)
                 }}>
                    <DialogTrigger asChild>
                         <Button size="lg"><ArrowRightCircle className="mr-2 h-5 w-5"/> Registrar Salida</Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">Registrar Salida de Repuestos</DialogTitle>
                            <DialogDescription>Selecciona los productos que salen del inventario para una reparación.</DialogDescription>
                        </DialogHeader>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                             <div className="space-y-2">
                                <Label htmlFor="destination">Destino / Taller</Label>
                                <Input id="destination" placeholder="Ej: Laboratorio Principal, Taller Externo" value={destination} onChange={e => setDestination(e.target.value)} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="technician-name">Técnico Responsable</Label>
                                <Input id="technician-name" placeholder="Nombre del técnico" value={technicianName} onChange={e => setTechnicianName(e.target.value)} />
                            </div>
                        </div>
                        <div className="flex-grow grid md:grid-cols-2 gap-6 overflow-hidden pt-4">
                            <div className="flex flex-col gap-4 overflow-hidden">
                                <h4 className="font-semibold">1. Buscar y Añadir Productos</h4>
                                <div className="relative">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input placeholder="Buscar por nombre o código..." value={productSearchTerm} onChange={e => setProductSearchTerm(e.target.value)} className="pl-8"/>
                                </div>
                                <ScrollArea className="border rounded-md flex-grow">
                                    <div className="p-1">
                                        {filteredProductsForSearch.length > 0 ? (
                                            filteredProductsForSearch.map(p => (
                                                <div key={p.id} className={cn("flex items-center justify-between p-2 hover:bg-muted/50 text-sm border-b cursor-pointer")} onClick={() => handleAddProductToStockOut(p as ProductWithQuantity)}>
                                                    <div><p className="font-semibold">{p.name}</p><p className="text-xs text-muted-foreground">{p.codigo}</p></div>
                                                    <Badge variant={p.stock > 0 ? "secondary" : "destructive"}>{p.stock} en stock</Badge>
                                                </div>
                                            ))
                                        ) : (<div className="p-4 text-center text-sm text-muted-foreground">No se encontraron productos.</div>)}
                                    </div>
                                </ScrollArea>
                            </div>
                            <div className="flex flex-col gap-2 overflow-hidden">
                                <h4 className="font-semibold">2. Productos a Retirar</h4>
                                <ScrollArea className="border rounded-md flex-grow">
                                    <Table>
                                        <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="w-24 text-center">Cant.</TableHead><TableHead className="w-8"></TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {stockOutItems.length === 0 ? (
                                                <TableRow><TableCell colSpan={3} className="h-24 text-center text-sm text-muted-foreground">Agrega productos desde la izquierda.</TableCell></TableRow>
                                            ) : (
                                                stockOutItems.map((item, index) => (
                                                    <TableRow key={item.productId}>
                                                        <TableCell className="font-medium text-xs py-1 align-top">{item.productName}</TableCell>
                                                        <TableCell className="text-center py-1 align-top">
                                                            <Input type="number" min="1" value={item.quantity} onChange={(e) => setStockOutItems(prev => prev.map((pi, i) => i === index ? {...pi, quantity: parseInt(e.target.value, 10) || 1} : pi))} className="h-8 text-center"/>
                                                        </TableCell>
                                                        <TableCell className="py-1 align-top">
                                                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setStockOutItems(p => p.filter((_, i) => i !== index))}><X className="h-4 w-4"/></Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </ScrollArea>
                            </div>
                        </div>
                        <DialogFooter className="pt-4">
                          <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cerrar</Button>
                          <Button onClick={handleFinalizeStockOut}>Confirmar Salida</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </header>
            
            <Card>
                 <CardHeader><CardTitle>Historial de Salidas de Repuestos</CardTitle><CardDescription>Lista de todos los movimientos de salida para reparaciones.</CardDescription></CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Producto</TableHead><TableHead>Destino</TableHead><TableHead>Técnico</TableHead><TableHead className="text-right">Cantidad</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {stockOutMovements.length > 0 ? (
                                stockOutMovements.map(mov => (
                                <TableRow key={mov.id}>
                                    <TableCell>{format(new Date(mov.date), "dd/MM/yyyy")}</TableCell>
                                    <TableCell className="font-medium">{mov.productName}</TableCell>
                                    <TableCell>{mov.destination}</TableCell>
                                    <TableCell>{mov.observaciones?.split('Técnico: ')[1]}</TableCell>
                                    <TableCell className="text-right"><Badge variant="destructive" className="text-red-600 bg-red-100">-{mov.quantity}</Badge></TableCell>
                                </TableRow>
                                ))
                            ) : ( <TableRow><TableCell colSpan={5} className="h-24 text-center">No hay salidas registradas.</TableCell></TableRow> )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

export default function SalidasPage() {
    return (
        <InventoryProvider>
            <StockOutComponent />
        </InventoryProvider>
    );
}
