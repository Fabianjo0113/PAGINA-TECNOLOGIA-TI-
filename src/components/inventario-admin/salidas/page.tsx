"use client";

import { useInventory } from "@/contexts/inventory-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Search, Loader2, X } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import type { InventarioProductoData } from "@/lib/schema";
import { getUsers } from "@/lib/actions/users";
import { Combobox } from "@/components/ui/combobox";

interface DispatchItem {
    productId: string;
    productName: string;
    productCode?: string;
    quantity: number;
}

interface ProductWithQuantity extends InventarioProductoData {
  id: string;
  quantity: number;
}

export default function StockOutComponent() {
    const { products, addStockMovement, movements } = useInventory();
    const { toast } = useToast();
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [dispatchItems, setDispatchItems] = useState<DispatchItem[]>([]);
    const [productSearchTerm, setProductSearchTerm] = useState('');
    const [selectedTechnician, setSelectedTechnician] = useState('');
    const [dispatchReason, setDispatchReason] = useState('');
    const [technicians, setTechnicians] = useState<{ label: string, value: string }[]>([]);

    useEffect(() => {
        const fetchTechnicians = async () => {
            const allUsers = await getUsers();
            const techUsers = allUsers.filter(u => u.role === 'tecnico' || u.role === 'admin');
            setTechnicians(techUsers.map(u => ({ label: u.displayName || u.email, value: u.id! })));
        };
        fetchTechnicians();
    }, []);

    const stockOutMovements = useMemo(() => 
        (movements || [])
            .filter(m => m.type === 'out' && m.observaciones?.startsWith('Salida para técnico'))
            .map(m => ({ ...m, productName: products.find(p => p.id === m.productId)?.nombre || 'Producto no encontrado' }))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        [movements, products]
    );
    
    const handleAddProductToDispatch = (product: ProductWithQuantity) => {
        if (!product.stock || product.stock <= 0) {
            toast({ title: 'Sin Stock', description: 'No puedes despachar un producto sin stock.', variant: 'destructive'});
            return;
        }
        setDispatchItems(prev => {
            const existingItemIndex = prev.findIndex(item => item.productId === product.id);
            if (existingItemIndex > -1) {
                const updatedItems = [...prev];
                if (updatedItems[existingItemIndex].quantity < product.stock) {
                    updatedItems[existingItemIndex].quantity += 1;
                } else {
                     toast({ title: 'Stock Máximo', description: 'No puedes despachar más unidades de las que hay en stock.', variant: 'destructive'});
                }
                return updatedItems;
            } else {
                return [...prev, {
                    productId: product.id,
                    productName: product.nombre || 'Producto sin nombre',
                    productCode: product.codigo,
                    quantity: 1,
                }];
            }
        });
    };

    const handleFinalizeDispatch = () => {
        const technicianName = technicians.find(t => t.value === selectedTechnician)?.label;
        if (!technicianName) {
            toast({ title: 'Información incompleta', description: 'Por favor, selecciona un técnico.', variant: 'destructive' });
            return;
        }
        if (dispatchItems.length === 0) {
            toast({ title: 'Sin productos', description: 'Agrega al menos un producto para despachar.', variant: 'destructive' });
            return;
        }

        dispatchItems.forEach(item => {
            const product = products.find(p => p.id === item.productId);
            if (!product || item.quantity > (product.stock || 0)) {
                 toast({ title: 'Stock insuficiente', description: `No hay suficiente stock para ${item.productName}.`, variant: 'destructive'});
                return;
            }

            addStockMovement({
                productId: item.productId,
                type: 'out',
                quantity: item.quantity,
                observaciones: `Salida para técnico: ${technicianName}. Motivo: ${dispatchReason || 'N/A'}.`,
                date: new Date().toISOString(),
            });
        });
        
        toast({ title: "Salida Registrada", description: `Se ha registrado la salida de ${dispatchItems.length} tipo(s) de producto(s).` });
        
        setIsModalOpen(false);
        setDispatchItems([]);
        setProductSearchTerm('');
        setSelectedTechnician('');
        setDispatchReason('');
    };
    
    const filteredProductsForSearch = useMemo(() => {
        if (!productSearchTerm) return products;
        return products.filter(product =>
            (product.nombre || '').toLowerCase().includes(productSearchTerm.toLowerCase()) ||
            (product.codigo || '').toLowerCase().includes(productSearchTerm.toLowerCase())
        );
    }, [products, productSearchTerm]);

    return (
        <div className="space-y-8">
             <header>
                <h1 className="text-2xl font-bold tracking-tight">Salida de Repuestos</h1>
                <p className="text-muted-foreground">Registra la entrega de repuestos y componentes a los técnicos para reparaciones.</p>
            </header>
            
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogTrigger asChild>
                    <Button size="lg" className="bg-[#2a2a2a] text-white hover:bg-gray-700"><ArrowLeft className="mr-2 h-5 w-5"/> Registrar Salida</Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle>Registrar Salida de Repuestos</DialogTitle>
                        <DialogDescription>Selecciona el técnico, el motivo y los productos a despachar.</DialogDescription>
                    </DialogHeader>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                        <div className="space-y-1">
                            <Label>Técnico</Label>
                            <Combobox options={technicians} value={selectedTechnician} onChange={setSelectedTechnician} placeholder="Seleccionar técnico..." />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="dispatch-reason">Motivo de la Salida</Label>
                            <Input id="dispatch-reason" placeholder="Ej: Reparación equipo XYZ" value={dispatchReason} onChange={e => setDispatchReason(e.target.value)} />
                        </div>
                    </div>
                     <div className="flex-grow grid md:grid-cols-2 gap-6 overflow-hidden pt-4">
                         <div className="flex flex-col gap-4 overflow-hidden">
                            <h4 className="font-semibold">Buscar y Añadir Productos</h4>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input placeholder="Buscar producto por nombre o código..." value={productSearchTerm} onChange={e => setProductSearchTerm(e.target.value)} className="pl-8"/>
                            </div>
                            <ScrollArea className="border rounded-md flex-grow">
                                <div className="p-1">
                                    {filteredProductsForSearch.length > 0 ? (
                                        filteredProductsForSearch.map(p => (
                                            <div key={p.id} className={cn("flex items-center justify-between p-2 hover:bg-muted/50 text-sm border-b cursor-pointer")} onClick={() => handleAddProductToDispatch(p as ProductWithQuantity)}>
                                                <div><p className="font-semibold">{p.nombre}</p><p className="text-xs text-muted-foreground">{p.codigo}</p></div>
                                                <Badge variant={(p.stock || 0) > 0 ? "secondary" : "destructive"}>{p.stock} en stock</Badge>
                                            </div>
                                        ))
                                    ) : (<div className="p-4 text-center text-sm text-muted-foreground">No se encontraron productos.</div>)}
                                </div>
                            </ScrollArea>
                        </div>
                        <div className="flex flex-col gap-2 overflow-hidden">
                            <h4 className="font-semibold">Productos para Despacho</h4>
                            <ScrollArea className="border rounded-md flex-grow">
                                <Table>
                                    <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="w-24 text-center">Cant.</TableHead><TableHead className="w-8"></TableHead></TableRow></TableHeader>
                                    <TableBody>
                                        {dispatchItems.length === 0 ? (
                                            <TableRow><TableCell colSpan={3} className="h-24 text-center text-sm text-muted-foreground">Agrega productos desde la izquierda.</TableCell></TableRow>
                                        ) : (
                                            dispatchItems.map((item, index) => (
                                                <TableRow key={item.productId}>
                                                    <TableCell className="font-medium text-xs py-1">{item.productName}</TableCell>
                                                    <TableCell className="text-center py-1"><Input type="number" min="1" value={item.quantity} onChange={(e) => setDispatchItems(prev => prev.map((pi, i) => i === index ? {...pi, quantity: parseInt(e.target.value, 10) || 1} : pi))} className="h-8 text-center"/></TableCell>
                                                    <TableCell className="py-1"><Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setDispatchItems(p => p.filter((_, i) => i !== index))}><X className="h-4 w-4"/></Button></TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </ScrollArea>
                        </div>
                     </div>
                    <DialogFooter className="pt-4">
                        <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
                        <Button onClick={handleFinalizeDispatch}>Confirmar Salida</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

             <Card>
                 <CardHeader><CardTitle>Historial de Salidas</CardTitle><CardDescription>Lista de todos los movimientos de salida de stock.</CardDescription></CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Producto</TableHead><TableHead>Técnico</TableHead><TableHead>Motivo</TableHead><TableHead className="text-right">Cantidad</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {stockOutMovements.length > 0 ? (
                                stockOutMovements.map(mov => (
                                <TableRow key={mov.id}>
                                    <TableCell>{format(new Date(mov.date), "dd/MM/yyyy HH:mm")}</TableCell>
                                    <TableCell className="font-medium">{mov.productName}</TableCell>
                                    <TableCell>{mov.observaciones?.match(/Salida para técnico: (.*?)\./)?.[1] || 'N/A'}</TableCell>
                                    <TableCell className="text-xs text-muted-foreground">{mov.observaciones?.match(/Motivo: (.*)/)?.[1] || 'N/A'}</TableCell>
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
