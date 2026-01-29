
"use client";

import { useInventoryStore } from "@/store/inventory-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { PlusCircle, Search, ArrowLeftCircle, Loader2, X, Info, Building } from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import type { InventarioProductoData, RemisionData } from "@/lib/schema";
import { getSuppliers, saveSupplier } from '@/lib/actions/suppliers';
import { saveRemision } from '@/lib/actions/remisiones';
import { getUserProfile } from "@/lib/actions/users";
import { SupplierForm, type SupplierFormValues } from "@/components/supplier-form";
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

interface ReturnItem {
    productId: string;
    productName: string;
    productCode?: string;
    quantity: number;
}

interface ProductWithQuantity extends InventarioProductoData {
  id: string;
  quantity: number;
}

function NewSupplierDialog({ onSupplierCreated }: { onSupplierCreated: (newSupplierId: string) => void }) {
    const [open, setOpen] = useState(false);
    const [isSavingSupplier, setIsSavingSupplier] = useState(false);
    const { toast } = useToast();

    const handleSaveSupplier = async (data: SupplierFormValues) => {
        setIsSavingSupplier(true);
        const result = await saveSupplier(data);
        setIsSavingSupplier(false);

        if (result.success && result.id) {
            toast({ title: "Proveedor Creado", description: `El proveedor "${data.nombre}" ha sido añadido.` });
            onSupplierCreated(result.id);
            setOpen(false);
        } else {
            toast({ title: "Error al crear proveedor", description: result.error || "No se pudo guardar el proveedor.", variant: "destructive" });
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button type="button" variant="outline">
                    <Building className="mr-2 h-4 w-4" /> Crear
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Crear Nuevo Proveedor</DialogTitle>
                    <DialogDescription>Añade un nuevo proveedor a tu lista.</DialogDescription>
                </DialogHeader>
                <SupplierForm onSubmit={handleSaveSupplier} isLoading={isSavingSupplier} className="py-4"/>
                <DialogFooter>
                    <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancelar</Button>
                    <Button type="submit" form="supplier-form-id" disabled={isSavingSupplier}>
                        {isSavingSupplier && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Guardar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function DevolucionesComponent() {
    const { products, addStockMovement, movements } = useInventoryStore();
    const { toast } = useToast();
    const router = useRouter();
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [returnItems, setReturnItems] = useState<ReturnItem[]>([]);
    const [productSearchTerm, setProductSearchTerm] = useState('');
    const [selectedSupplier, setSelectedSupplier] = useState('');
    const [generalReturnReason, setGeneralReturnReason] = useState('');
    const [suppliers, setSuppliers] = useState<{ label: string, value: string }[]>([]);
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [currentUserProfile, setCurrentUserProfile] = useState<any>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            setCurrentUser(user);
            if(user) {
                const profile = await getUserProfile(user.uid);
                setCurrentUserProfile(profile);
            }
        });
        return () => unsubscribe();
    }, []);

    const fetchSuppliers = async () => {
        const supplierData = await getSuppliers();
        setSuppliers(supplierData.map(s => ({ label: s.nombre, value: s.id })));
    };

    useEffect(() => {
        fetchSuppliers();
    }, []);

    const returnMovements = useMemo(() => 
        (movements || [])
            .filter(m => m.type === 'out' && m.observaciones?.startsWith('Devolución a proveedor'))
            .map(m => ({ ...m, productName: products.find(p => p.id === m.productId)?.nombre || 'Producto no encontrado' }))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        [movements, products]
    );
    
    const handleAddProductToReturn = (product: ProductWithQuantity) => {
        if (!product.stock || product.stock <= 0) {
            toast({ title: 'Sin Stock', description: 'No puedes devolver un producto sin stock.', variant: 'destructive'});
            return;
        }
        setReturnItems(prev => {
            const existingItemIndex = prev.findIndex(item => item.productId === product.id);
            if (existingItemIndex > -1) {
                const updatedItems = [...prev];
                if (updatedItems[existingItemIndex].quantity < product.stock) {
                    updatedItems[existingItemIndex].quantity += 1;
                } else {
                     toast({ title: 'Stock Máximo', description: 'No puedes devolver más unidades de las que hay en stock.', variant: 'destructive'});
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

    const handleFinalizeReturn = async () => {
        const supplierName = suppliers.find(s => s.value === selectedSupplier)?.label;
        if (!supplierName) {
            toast({ title: 'Información incompleta', description: 'Por favor, selecciona un proveedor.', variant: 'destructive' });
            return;
        }
        if (returnItems.length === 0) {
            toast({ title: 'Sin productos', description: 'Agregue al menos un producto a la devolución.', variant: 'destructive' });
            return;
        }

        // 1. Create stock movements
        for (const item of returnItems) {
            if(item.quantity <= 0) {
                toast({ title: 'Cantidad inválida', description: `La cantidad para ${item.productName} debe ser mayor a cero.`, variant: 'destructive'});
                return;
            }
            const product = products.find(p => p.id === item.productId);
            if (item.quantity > (product?.stock || 0)) {
                 toast({ title: 'Stock insuficiente', description: `No puedes devolver más unidades de ${item.productName} de las que hay en stock.`, variant: 'destructive'});
                return;
            }

            await addStockMovement({
                productId: item.productId,
                type: 'out',
                quantity: item.quantity,
                observaciones: `Devolución a proveedor: ${supplierName}. Motivo: ${generalReturnReason || 'No especificado'}`,
                supplier: supplierName,
                date: new Date().toISOString(),
            });
        }
        
        toast({ 
            title: "Devolución Registrada", 
            description: `Se ha registrado la salida de stock. Redirigiendo para crear la remisión...`,
            duration: 5000,
        });

        // 2. Prepare data for Remision form and redirect
        const remisionDataForRedirect = {
            origen: 'Bodega Principal',
            destino: supplierName,
            elementos: JSON.stringify(returnItems.map(item => ({
                serial: item.productCode || item.productId,
                cantidad: item.quantity,
                descripcion: item.productName,
            }))),
            observaciones: `Devolución a proveedor. Motivo general: ${generalReturnReason || 'N/A'}`,
            entregaNombre: currentUserProfile?.displayName || currentUser?.displayName || 'Sistema',
            entregaCC: currentUserProfile?.documentoIdentidad || '',
        };

        const queryParams = new URLSearchParams(remisionDataForRedirect);
        router.push(`/remisiones?${queryParams.toString()}`);
        
        setIsModalOpen(false);
        setReturnItems([]);
        setProductSearchTerm('');
        setSelectedSupplier('');
        setGeneralReturnReason('');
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
             <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight">Devoluciones a Proveedores</h1>
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Info className="h-5 w-5 text-muted-foreground" />
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Devoluciones a Proveedores</DialogTitle>
                                <DialogDescription>
                                    Esta sección te permite registrar la devolución de productos a tus proveedores, ajustando el stock automáticamente y generando una guía de remisión.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter>
                                <DialogClose asChild><Button type="button">Cerrar</Button></DialogClose>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
                 <Dialog open={isModalOpen} onOpenChange={(isOpen) => {
                    if(!isOpen) {
                        setReturnItems([]);
                        setProductSearchTerm('');
                        setSelectedSupplier('');
                        setGeneralReturnReason('');
                    }
                    setIsModalOpen(isOpen)
                 }}>
                    <DialogTrigger asChild>
                         <Button size="lg"><ArrowLeftCircle className="mr-2 h-5 w-5"/> Registrar Devolución</Button>
                    </DialogTrigger>
                    <DialogContent className="w-[95vw] max-w-4xl h-auto md:h-[80vh] flex flex-col p-0">
                        <DialogHeader className="p-6 pb-0">
                            <DialogTitle className="flex items-center gap-2">Registrar Devolución a Proveedor</DialogTitle>
                            <DialogDescription>Selecciona el proveedor y los productos que deseas devolver.</DialogDescription>
                        </DialogHeader>
                        <div className="flex-grow space-y-4 overflow-auto p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex items-end gap-2">
                                    <div className="flex-1 space-y-2">
                                        <Label>Proveedor</Label>
                                        <Select onValueChange={setSelectedSupplier} value={selectedSupplier}>
                                            <SelectTrigger><SelectValue placeholder="Seleccionar proveedor..." /></SelectTrigger>
                                            <SelectContent>{suppliers.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                                        </Select>
                                    </div>
                                    <NewSupplierDialog
                                        onSupplierCreated={async (newSupplierId) => {
                                            await fetchSuppliers();
                                            setSelectedSupplier(newSupplierId);
                                        }}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="general-return-reason">Motivo General de la Devolución</Label>
                                    <Textarea id="general-return-reason" placeholder="Ej: Productos incorrectos, llegaron dañados..." value={generalReturnReason} onChange={e => setGeneralReturnReason(e.target.value)} />
                                </div>
                            </div>
                            <div className="flex-grow grid md:grid-cols-2 gap-6 overflow-hidden pt-4">
                                <div className="flex flex-col gap-4 overflow-hidden">
                                    <h4 className="font-semibold">1. Buscar y Añadir Productos</h4>
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input placeholder="Buscar producto por nombre o código..." value={productSearchTerm} onChange={e => setProductSearchTerm(e.target.value)} className="pl-8"/>
                                    </div>
                                    <ScrollArea className="border rounded-md flex-grow">
                                        <div className="p-1">
                                            {filteredProductsForSearch.length > 0 ? (
                                                filteredProductsForSearch.map(p => (
                                                    <div key={p.id} className={cn("flex items-center justify-between p-2 hover:bg-muted/50 text-sm border-b cursor-pointer")} onClick={() => handleAddProductToReturn(p as ProductWithQuantity)}>
                                                        <div><p className="font-semibold">{p.nombre}</p><p className="text-xs text-muted-foreground">{p.codigo}</p></div>
                                                        <Badge variant={(p.stock || 0) > 0 ? "secondary" : "destructive"}>{p.stock} en stock</Badge>
                                                    </div>
                                                ))
                                            ) : (<div className="p-4 text-center text-sm text-muted-foreground">No se encontraron productos.</div>)}
                                        </div>
                                    </ScrollArea>
                                </div>
                                <div className="flex flex-col gap-2 overflow-hidden">
                                    <h4 className="font-semibold">2. Productos a Devolver</h4>
                                    <div className="table-responsive border rounded-md flex-grow">
                                        <Table>
                                            <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="w-24 text-center">Cant.</TableHead><TableHead className="w-8"></TableHead></TableRow></TableHeader>
                                            <TableBody>
                                                {returnItems.length === 0 ? (
                                                    <TableRow><TableCell colSpan={3} className="h-24 text-center text-sm text-muted-foreground">Agrega productos desde la izquierda.</TableCell></TableRow>
                                                ) : (
                                                    returnItems.map((item, index) => (
                                                        <TableRow key={item.productId}>
                                                            <TableCell className="font-medium text-xs py-1 align-top">{item.productName}</TableCell>
                                                            <TableCell className="text-center py-1 align-top">
                                                                <Input type="number" min="1" value={item.quantity} onChange={(e) => setReturnItems(prev => prev.map((pi, i) => i === index ? {...pi, quantity: parseInt(e.target.value, 10) || 1} : pi))} className="h-8 text-center"/>
                                                            </TableCell>
                                                            <TableCell className="py-1 align-top">
                                                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setReturnItems(p => p.filter((_, i) => i !== index))}><X className="h-4 w-4"/></Button>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))
                                                )}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <DialogFooter className="p-6 pt-0">
                          <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cerrar</Button>
                          <Button onClick={handleFinalizeReturn}>Confirmar Devolución y Generar Remisión</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </header>
            
            <Card>
                 <CardHeader><CardTitle>Historial de Devoluciones a Proveedores</CardTitle><CardDescription>Lista de todos los movimientos de salida por devolución.</CardDescription></CardHeader>
                <CardContent>
                    <div className="table-responsive">
                        <Table>
                            <TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Producto</TableHead><TableHead>Proveedor</TableHead><TableHead>Motivo</TableHead><TableHead className="text-right">Cantidad Devuelta</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {returnMovements.length > 0 ? (
                                    returnMovements.map(mov => (
                                    <TableRow key={mov.id}>
                                        <TableCell>{format(new Date(mov.date), "dd/MM/yyyy")}</TableCell>
                                        <TableCell className="font-medium">{mov.productName}</TableCell>
                                        <TableCell>{mov.supplier}</TableCell>
                                        <TableCell className="text-xs text-muted-foreground">{mov.observaciones?.replace('Devolución a proveedor: ' + mov.supplier + '. Motivo: ', '')}</TableCell>
                                        <TableCell className="text-right"><Badge variant="destructive" className="text-red-600 bg-red-100">-{mov.quantity}</Badge></TableCell>
                                    </TableRow>
                                    ))
                                ) : ( <TableRow><TableCell colSpan={5} className="h-24 text-center">No hay devoluciones registradas.</TableCell></TableRow> )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
