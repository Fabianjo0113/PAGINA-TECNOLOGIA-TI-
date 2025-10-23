
"use client";

import { useInventory } from "@/contexts/inventory-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { PlusCircle, CalendarIcon, ArrowDown, Search, PackagePlus, ShoppingCart, DollarSign, X, Building, Loader2 } from "lucide-react";
import { useState, useMemo } from "react";
import { format } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { InventarioProductoForm } from "@/components/inventario-producto-form";
import type { InventarioProductoData } from "@/lib/schema";
import { saveInventarioProducto } from "@/lib/actions";
import { formatCurrency } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { initialSuppliers, setSuppliers as saveSuppliersToDB, type Supplier } from "@/lib/suppliers";
import { Combobox } from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form as RHForm } from "@/components/ui/form";


interface PurchaseItem {
    productId: string;
    productName: string;
    productCode?: string;
    quantity: number;
    precioCompra: number;
}

interface ProductWithQuantity extends InventarioProductoData {
  id: string;
  quantity: number;
}

const supplierSchema = z.object({
  nombre: z.string().min(3, "El nombre es requerido."),
  nit: z.string().min(5, "El NIT es requerido.").optional().or(z.literal('')),
  direccion: z.string().min(5, "La dirección es requerida.").optional().or(z.literal('')),
  ciudad: z.string().min(3, "La ciudad es requerida.").optional().or(z.literal('')),
  telefono: z.string().min(7, "El teléfono es requerido.").optional().or(z.literal('')),
  email: z.string().email("Correo electrónico inválido.").optional().or(z.literal('')),
  contacto: z.string().min(3, "El nombre del contacto es requerido.").optional().or(z.literal('')),
});
type SupplierFormValues = z.infer<typeof supplierSchema>;


function StockInComponent() {
    const { productsWithQuantity, addStockMovement, movements, refreshProducts } = useInventory();
    const [searchTerm, setSearchTerm] = useState("");
    const { toast } = useToast();
    
    // State for the new purchase modal
    const [isNewPurchaseModalOpen, setIsNewPurchaseModalOpen] = useState(false);
    const [purchaseInfo, setPurchaseInfo] = useState({ supplier: '', numeroFactura: '', date: new Date() as Date | undefined });
    const [purchaseItems, setPurchaseItems] = useState<PurchaseItem[]>([]);
    const [productSearchTerm, setProductSearchTerm] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<(ProductWithQuantity & { quantityToAdd?: number, price?: number }) | null>(null);

    // State for the new product modal within the purchase modal
    const [isNewProductModalOpen, setIsNewProductModalOpen] = useState(false);
    const [isSavingNewProduct, setIsSavingNewProduct] = useState(false);

    // State for supplier management
    const [suppliers, setSuppliers] = useState<Supplier[]>(initialSuppliers);
    const [isNewSupplierModalOpen, setIsNewSupplierModalOpen] = useState(false);
    const [isSavingSupplier, setIsSavingSupplier] = useState(false);
    
    const supplierOptions = useMemo(() => suppliers.map(s => ({ label: s.nombre, value: s.nombre })), [suppliers]);

    const supplierForm = useForm<SupplierFormValues>({
        resolver: zodResolver(supplierSchema),
        defaultValues: { nombre: '', nit: '', direccion: '', ciudad: '', telefono: '', email: '', contacto: '' },
    });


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

    const handleSaveSupplier = (data: SupplierFormValues) => {
        setIsSavingSupplier(true);
        // Simulate saving
        setTimeout(() => {
            const newSupplier: Supplier = { 
                id: Date.now().toString(), 
                ...data,
            };
            const updatedSuppliers = [...suppliers, newSupplier].sort((a,b) => a.nombre.localeCompare(b.nombre));
            saveSuppliersToDB(updatedSuppliers);
            setSuppliers(updatedSuppliers);
            setPurchaseInfo(p => ({ ...p, supplier: newSupplier.nombre })); // Auto-select new supplier
            setIsSavingSupplier(false);
            setIsNewSupplierModalOpen(false);
            supplierForm.reset();
            toast({ title: "Proveedor Creado", description: `El proveedor "${data.nombre}" ha sido añadido.` });
        }, 500);
    };

    const stockInMovements = useMemo(() => 
        (movements || [])
            .filter(m => m.type === 'in')
            .map(m => ({ ...m, productName: productsWithQuantity.find(p => p.id === m.productId)?.nombre || 'Producto no encontrado' }))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        [movements, productsWithQuantity]
    );

    const handleAddProductToPurchase = () => {
        if (!selectedProduct || !selectedProduct.quantityToAdd || selectedProduct.quantityToAdd <= 0) {
            toast({ title: "Datos inválidos", description: "Selecciona un producto y especifica una cantidad mayor a cero.", variant: 'destructive' });
            return;
        }

        setPurchaseItems(prev => {
            const existingItemIndex = prev.findIndex(item => item.productId === selectedProduct.id);
            if (existingItemIndex > -1) {
                const updatedItems = [...prev];
                updatedItems[existingItemIndex].quantity += selectedProduct.quantityToAdd || 0;
                updatedItems[existingItemIndex].precioCompra = selectedProduct.price || 0;
                return updatedItems;
            } else {
                return [...prev, {
                    productId: selectedProduct.id,
                    productName: selectedProduct.nombre,
                    productCode: selectedProduct.codigo,
                    quantity: selectedProduct.quantityToAdd,
                    precioCompra: selectedProduct.price || 0,
                }];
            }
        });
        setSelectedProduct(null);
        setProductSearchTerm('');
    };

    const handleFinalizePurchase = () => {
        if (!purchaseInfo.supplier || !purchaseInfo.numeroFactura || !purchaseInfo.date) {
            toast({ title: 'Información incompleta', description: 'Por favor, complete los datos del proveedor, factura y fecha.', variant: 'destructive' });
            return;
        }
        if (purchaseItems.length === 0) {
            toast({ title: 'Sin productos', description: 'Agregue al menos un producto a la compra.', variant: 'destructive' });
            return;
        }

        purchaseItems.forEach(item => {
            addStockMovement({
                productId: item.productId,
                type: 'in',
                quantity: item.quantity,
                supplier: purchaseInfo.supplier,
                numeroFactura: purchaseInfo.numeroFactura,
                date: purchaseInfo.date!.toISOString(),
                precioCompra: item.precioCompra
            });
        });
        
        toast({ title: "Compra Registrada", description: `${purchaseItems.length} producto(s) añadido(s) al inventario.` });
        
        // Reset state and close modal
        setIsNewPurchaseModalOpen(false);
        setPurchaseInfo({ supplier: '', numeroFactura: '', date: new Date() });
        setPurchaseItems([]);
        setProductSearchTerm('');
    };
    
    const filteredProductsForSearch = useMemo(() => {
        if (!productSearchTerm) return [];
        return productsWithQuantity.filter(product =>
            (product.nombre || '').toLowerCase().includes(productSearchTerm.toLowerCase()) ||
            (product.codigo || '').toLowerCase().includes(productSearchTerm.toLowerCase())
        ).slice(0, 5); // Limit results for performance
    }, [productsWithQuantity, productSearchTerm]);

    return (
        <div className="space-y-8">
             <Dialog open={isNewPurchaseModalOpen} onOpenChange={(isOpen) => {
                if(!isOpen) {
                    setPurchaseInfo({ supplier: '', numeroFactura: '', date: new Date() });
                    setPurchaseItems([]);
                    setProductSearchTerm('');
                }
                setIsNewPurchaseModalOpen(isOpen)
             }}>
                <DialogTrigger asChild>
                     <Button size="lg"><PlusCircle className="mr-2 h-5 w-5"/> Registrar Nueva Compra</Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2"><ShoppingCart className="h-6 w-6 text-primary"/>Registrar Compra de Repuestos</DialogTitle>
                        <DialogDescription>Añade nuevas unidades de productos comprados al inventario.</DialogDescription>
                    </DialogHeader>
                    
                    <div className="grid md:grid-cols-3 gap-4 pt-4">
                        <div className="md:col-span-2 grid grid-cols-2 gap-2 items-end">
                            <div className="space-y-1">
                                <Label>Proveedor</Label>
                                <Combobox
                                    options={supplierOptions}
                                    value={purchaseInfo.supplier}
                                    onChange={(value) => setPurchaseInfo(p => ({ ...p, supplier: value }))}
                                    placeholder="Seleccionar proveedor..."
                                />
                            </div>
                            <Button type="button" variant="outline" onClick={() => setIsNewSupplierModalOpen(true)}>
                                <Building className="mr-2 h-4 w-4" /> Crear Proveedor
                            </Button>
                        </div>
                        <div className="flex-1 space-y-1">
                            <Label>Nº Factura</Label>
                            <Input placeholder="Nº Factura" value={purchaseInfo.numeroFactura} onChange={(e) => setPurchaseInfo(p => ({...p, numeroFactura: e.target.value}))}/>
                        </div>
                        <div className="flex-1 space-y-1">
                             <Label>Fecha de Compra</Label>
                             <Popover>
                                <PopoverTrigger asChild><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !purchaseInfo.date && "text-muted-foreground")}><CalendarIcon className="mr-2 h-4 w-4" />{purchaseInfo.date ? (format(purchaseInfo.date, "PPP")) : (<span>Elige fecha</span>)}</Button></PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={purchaseInfo.date} onSelect={(d) => setPurchaseInfo(p => ({...p, date: d}))} initialFocus/></PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    <Separator />
                    
                    <div className="flex-grow grid md:grid-cols-2 gap-6 overflow-hidden">
                        <div className="flex flex-col gap-4">
                             <h4 className="font-semibold">Buscar y Agregar Productos</h4>
                             <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input placeholder="Buscar producto por nombre o código..." value={productSearchTerm} onChange={e => setProductSearchTerm(e.target.value)} className="pl-8"/>
                             </div>

                             {productSearchTerm && (
                                <div className="border rounded-md">
                                    {filteredProductsForSearch.map(p => (
                                        <div key={p.id} className="p-2 hover:bg-muted cursor-pointer text-sm" onClick={() => { setSelectedProduct(p); setProductSearchTerm(p.nombre) }}>
                                            {p.nombre} <span className="text-xs text-muted-foreground">({p.codigo}) - Stock: {p.quantity}</span>
                                        </div>
                                    ))}
                                    {filteredProductsForSearch.length === 0 && <p className="p-2 text-sm text-muted-foreground">No se encontraron productos.</p>}
                                </div>
                             )}

                             {selectedProduct && (
                                <Card className="bg-muted/50">
                                    <CardContent className="pt-6 flex flex-col md:flex-row gap-4 items-center">
                                        <div className="flex-grow space-y-2">
                                            <Label>Cantidad para <span className="font-bold">{selectedProduct.nombre}</span></Label>
                                            <Input type="number" min="1" placeholder="Cantidad" onChange={e => setSelectedProduct(p => p ? ({...p, quantityToAdd: parseInt(e.target.value, 10)}) : null)}/>
                                        </div>
                                         <div className="flex-grow space-y-2">
                                            <Label>Precio de Compra (Unitario)</Label>
                                            <div className="relative"><DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input type="number" min="0" placeholder="Precio" className="pl-8" onChange={e => setSelectedProduct(p => p ? ({...p, price: parseFloat(e.target.value)}) : null)} /></div>
                                        </div>
                                        <Button onClick={handleAddProductToPurchase} className="mt-auto"><PlusCircle className="mr-2 h-4 w-4"/>Agregar a Compra</Button>
                                    </CardContent>
                                </Card>
                             )}
                        </div>
                        <div className="flex flex-col">
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="font-semibold">Productos en esta Compra</h4>
                                 <Dialog open={isNewProductModalOpen} onOpenChange={setIsNewProductModalOpen}>
                                    <DialogTrigger asChild>
                                        <Button variant="outline" size="sm"><PackagePlus className="mr-2 h-4 w-4"/>Añadir Nuevo</Button>
                                    </DialogTrigger>
                                     <DialogContent className="max-w-2xl">
                                        <DialogHeader>
                                        <DialogTitle>Registrar Nuevo Producto</DialogTitle>
                                        <DialogDescription>Crea un nuevo producto que no existe en el inventario.</DialogDescription>
                                        </DialogHeader>
                                        <InventarioProductoForm onSubmit={handleSaveNewProduct} isLoading={isSavingNewProduct} className="max-h-[70vh] overflow-y-auto p-1" />
                                    </DialogContent>
                                </Dialog>
                            </div>
                            <ScrollArea className="border rounded-md p-2 flex-grow">
                                {purchaseItems.length === 0 ? (
                                    <div className="h-full flex items-center justify-center text-sm text-muted-foreground">No hay productos agregados.</div>
                                ) : (
                                    <Table>
                                        <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="text-center">Cant.</TableHead><TableHead className="text-right">Precio</TableHead><TableHead className="w-8"></TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {purchaseItems.map((item, index) => (
                                                <TableRow key={item.productId}>
                                                    <TableCell className="font-medium text-xs">{item.productName}</TableCell>
                                                    <TableCell className="text-center">{item.quantity}</TableCell>
                                                    <TableCell className="text-right">{formatCurrency(item.precioCompra)}</TableCell>
                                                    <TableCell>
                                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setPurchaseItems(p => p.filter((_, i) => i !== index))}>
                                                            <X className="h-4 w-4"/>
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </ScrollArea>
                        </div>
                    </div>
                    
                    <DialogFooter className="pt-4">
                      <Button variant="outline" onClick={() => setIsNewPurchaseModalOpen(false)}>Cerrar</Button>
                      <Button onClick={handleFinalizePurchase}>Confirmar y Registrar Compra</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Modal for creating a new supplier */}
            <Dialog open={isNewSupplierModalOpen} onOpenChange={setIsNewSupplierModalOpen}>
                <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>Crear Nuevo Proveedor</DialogTitle>
                        <DialogDescription>Añade un nuevo proveedor a tu lista.</DialogDescription>
                    </DialogHeader>
                    <RHForm {...supplierForm}>
                        <form onSubmit={supplierForm.handleSubmit(handleSaveSupplier)} className="space-y-4 py-4">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               <FormField control={supplierForm.control} name="nombre" render={({ field }) => (
                                    <FormItem><FormLabel>Nombre Proveedor</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                               <FormField control={supplierForm.control} name="nit" render={({ field }) => (
                                    <FormItem><FormLabel>NIT</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                            </div>
                            <FormField control={supplierForm.control} name="direccion" render={({ field }) => (
                                <FormItem><FormLabel>Dirección</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )}/>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField control={supplierForm.control} name="ciudad" render={({ field }) => (
                                    <FormItem><FormLabel>Ciudad</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <FormField control={supplierForm.control} name="telefono" render={({ field }) => (
                                    <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                            </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               <FormField control={supplierForm.control} name="email" render={({ field }) => (
                                    <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <FormField control={supplierForm.control} name="contacto" render={({ field }) => (
                                    <FormItem><FormLabel>Contacto Principal</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                            </div>
                            <DialogFooter className="pt-4">
                                <Button type="button" variant="outline" onClick={() => setIsNewSupplierModalOpen(false)}>Cancelar</Button>
                                <Button type="submit" disabled={isSavingSupplier}>
                                    {isSavingSupplier && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Guardar Proveedor
                                </Button>
                            </DialogFooter>
                        </form>
                    </RHForm>
                </DialogContent>
            </Dialog>

            <Card>
                 <CardHeader>
                    <CardTitle>Historial de Compras</CardTitle>
                    <CardDescription>Lista de todos los movimientos de entrada de stock.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Fecha</TableHead>
                                <TableHead>Producto</TableHead>
                                <TableHead>Proveedor</TableHead>
                                <TableHead>Factura Nº</TableHead>
                                <TableHead className="text-right">Precio Unit.</TableHead>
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
                                    <TableCell>{mov.numeroFactura}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(mov.precioCompra || 0)}</TableCell>
                                    <TableCell className="text-right"><Badge variant="secondary" className="text-emerald-600 bg-emerald-100">+{mov.quantity}</Badge></TableCell>
                                </TableRow>
                                ))
                            ) : ( <TableRow><TableCell colSpan={6} className="h-24 text-center">No hay compras registradas.</TableCell></TableRow> )}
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

    