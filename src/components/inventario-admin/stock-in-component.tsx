
"use client";

import { useInventory } from "@/contexts/inventory-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { PlusCircle, CalendarIcon, ArrowDown, Search, PackagePlus, ShoppingCart, DollarSign, X, Building, Loader2 } from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { type InventarioProductoData } from '@/lib/schema';
import { saveProduct } from '@/lib/actions';
import { getSuppliers, saveSupplier } from '@/lib/actions/suppliers';
import { formatCurrency } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Combobox } from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { SupplierForm, type SupplierFormValues } from "@/components/supplier-form";
import { InventarioProductoForm } from '../inventario-producto-form';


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
                <Button type="button" variant="outline" className="bg-gray-700 border-gray-600 hover:bg-gray-600">
                    <Building className="mr-2 h-4 w-4" /> Crear
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] bg-[#1c1c1c] border-gray-700 text-white">
                <DialogHeader>
                    <DialogTitle className="text-white">Crear Nuevo Proveedor</DialogTitle>
                    <DialogDescription className="text-gray-400">Añade un nuevo proveedor a tu lista.</DialogDescription>
                </DialogHeader>
                <SupplierForm onSubmit={handleSaveSupplier} isLoading={isSavingSupplier} className="py-4"/>
                <DialogFooter>
                    <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancelar</Button>
                    <Button type="submit" form="supplier-form-id" disabled={isSavingSupplier} className="bg-[#00aaaa] hover:bg-[#008888] text-black">
                        {isSavingSupplier && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Guardar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function StockInComponent() {
    const { products, addStockMovement, movements, refreshProducts } = useInventory();
    const [searchTerm, setSearchTerm] = useState("");
    const { toast } = useToast();
    
    const [isNewPurchaseModalOpen, setIsNewPurchaseModalOpen] = useState(false);
    const [purchaseInfo, setPurchaseInfo] = useState({ supplier: '', numeroFactura: '', date: new Date() as Date | undefined });
    const [purchaseItems, setPurchaseItems] = useState<PurchaseItem[]>([]);
    const [productSearchTerm, setProductSearchTerm] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<(InventarioProductoData & { id: string, quantityToAdd?: number }) | null>(null);

    const [isNewProductModalOpen, setIsNewProductModalOpen] = useState(false);
    const [isSavingNewProduct, setIsSavingNewProduct] = useState(false);

    const [suppliers, setSuppliers] = useState<{ label: string, value: string }[]>([]);
    const [isNewSupplierModalOpen, setIsNewSupplierModalOpen] = useState(false);
    const [isSavingSupplier, setIsSavingSupplier] = useState(false);
    
    const fetchSuppliers = async () => {
        const supplierData = await getSuppliers();
        setSuppliers(supplierData.map(s => ({ label: s.nombre, value: s.id })));
    };

    useEffect(() => {
        fetchSuppliers();
    }, []);


    const handleSaveNewProduct = async (data: InventarioProductoData) => {
        setIsSavingNewProduct(true);
        const result = await saveProduct({ ...data, origen: 'Compra' });
        if (result.id) {
            toast({ title: "Producto Registrado", description: `${data.name} ha sido añadido.` });
            setIsNewProductModalOpen(false);
            refreshProducts(); // Refresh the product list
        } else {
            toast({ title: "Error", description: result.error || "No se pudo registrar el producto", variant: "destructive" });
        }
        setIsSavingNewProduct(false);
    };

    const stockInMovements = useMemo(() => 
        (movements || [])
            .filter(m => m.type === 'in' && m.supplier !== 'Laboratorio (Recuperado)')
            .map(m => ({ ...m, productName: products.find(p => p.id === m.productId)?.nombre || 'Producto no encontrado' }))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        [movements, products]
    );

    const handleAddProductToPurchase = () => {
        if (!selectedProduct) return;
        const quantity = selectedProduct.quantityToAdd || 1;
        
        if (quantity <= 0) {
            toast({ title: 'Datos inválidos', description: 'La cantidad debe ser un valor positivo.', variant: 'destructive'});
            return;
        }

        setPurchaseItems(prev => {
            const existingItemIndex = prev.findIndex(item => item.productId === selectedProduct.id);
            if (existingItemIndex > -1) {
                const updatedItems = [...prev];
                updatedItems[existingItemIndex].quantity += quantity;
                return updatedItems;
            } else {
                return [...prev, {
                    productId: selectedProduct.id,
                    productName: selectedProduct.nombre,
                    productCode: selectedProduct.codigo,
                    quantity: quantity,
                    precioCompra: selectedProduct.precioCompra || 0,
                }];
            }
        });
        setSelectedProduct(null); // Clear selection after adding
    };

    const handleFinalizePurchase = () => {
        const supplierName = suppliers.find(s => s.value === purchaseInfo.supplier)?.label;
        if (!supplierName || !purchaseInfo.numeroFactura || !purchaseInfo.date) {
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
                supplier: supplierName,
                numeroFactura: purchaseInfo.numeroFactura,
                date: purchaseInfo.date!.toISOString(),
                precioCompra: item.precioCompra
            });
        });
        
        toast({ title: "Compra Registrada", description: `${purchaseItems.length} producto(s) añadido(s) al inventario.` });
        
        setIsNewPurchaseModalOpen(false);
        setPurchaseInfo({ supplier: '', numeroFactura: '', date: new Date() });
        setPurchaseItems([]);
        setProductSearchTerm('');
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
                <h1 className="text-2xl font-bold tracking-tight">Registrar Compra de Repuestos</h1>
                <p className="text-muted-foreground">Añade nuevas unidades de productos comprados al inventario.</p>
            </header>

             <Dialog open={isNewPurchaseModalOpen} onOpenChange={(isOpen) => {
                if(!isOpen) {
                    setPurchaseInfo({ supplier: '', numeroFactura: '', date: new Date() });
                    setPurchaseItems([]);
                    setProductSearchTerm('');
                    setSelectedProduct(null);
                }
                setIsNewPurchaseModalOpen(isOpen)
             }}>
                <DialogTrigger asChild>
                     <Button size="lg"><PlusCircle className="mr-2 h-5 w-5"/> Registrar Nueva Compra</Button>
                </DialogTrigger>
                <DialogContent className="w-[95vw] max-w-4xl h-auto md:h-[90vh] flex flex-col bg-[#1c1c1c] border-gray-700 text-white">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-white"><ShoppingCart className="h-6 w-6 text-[#00cccc]"/>Registrar Compra de Repuestos</DialogTitle>
                        <DialogDescription className="text-gray-400">Añade nuevas unidades de productos comprados al inventario.</DialogDescription>
                    </DialogHeader>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-4">
                        <div className="lg:col-span-2 flex flex-col sm:flex-row gap-2 items-end">
                            <div className="flex-1 space-y-1 w-full">
                                <Label className="text-gray-300">Proveedor</Label>
                                <Combobox
                                    options={suppliers}
                                    value={purchaseInfo.supplier}
                                    onChange={(value) => setPurchaseInfo(p => ({ ...p, supplier: value }))}
                                    placeholder="Seleccionar o buscar proveedor..."
                                />
                            </div>
                            <Dialog open={isNewSupplierModalOpen} onOpenChange={setIsNewSupplierModalOpen}>
                                <DialogTrigger asChild>
                                    <Button type="button" variant="outline" className="bg-gray-700 border-gray-600 hover:bg-gray-600 w-full sm:w-auto">
                                        <Building className="mr-2 h-4 w-4" /> Crear
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-[600px] bg-[#1c1c1c] border-gray-700 text-white">
                                    <DialogHeader>
                                        <DialogTitle className="text-white">Crear Nuevo Proveedor</DialogTitle>
                                        <DialogDescription className="text-gray-400">Añade un nuevo proveedor a tu lista.</DialogDescription>
                                    </DialogHeader>
                                    <SupplierForm onSubmit={handleSaveSupplier} isLoading={isSavingSupplier} className="py-4"/>
                                    <DialogFooter>
                                        <Button type="button" variant="secondary" onClick={() => setIsNewSupplierModalOpen(false)}>Cancelar</Button>
                                        <Button type="submit" form="supplier-form-id" disabled={isSavingSupplier} className="bg-[#00aaaa] hover:bg-[#008888] text-black">
                                            {isSavingSupplier && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            Guardar
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        </div>
                        <div className="flex-1 space-y-1">
                            <Label className="text-gray-300">Nº Factura</Label>
                            <Input placeholder="Nº Factura" value={purchaseInfo.numeroFactura} onChange={(e) => setPurchaseInfo(p => ({...p, numeroFactura: e.target.value}))} className="bg-[#2a2a2a] border-gray-700"/>
                        </div>
                        <div className="flex-1 space-y-1">
                             <Label className="text-gray-300">Fecha de Compra</Label>
                             <Popover>
                                <PopoverTrigger asChild><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal bg-[#2a2a2a] border-gray-700 hover:bg-gray-800", !purchaseInfo.date && "text-muted-foreground")}><CalendarIcon className="mr-2 h-4 w-4" />{purchaseInfo.date ? (format(purchaseInfo.date, "PPP", { locale: es })) : (<span>Elige fecha</span>)}</Button></PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={purchaseInfo.date} onSelect={(d) => setPurchaseInfo(p => ({...p, date: d}))} initialFocus/></PopoverContent>
                            </Popover>
                        </div>
                    </div>
                    
                    <div className="flex-grow grid lg:grid-cols-2 gap-6 overflow-hidden pt-4">
                        <div className="flex flex-col gap-4 overflow-hidden">
                            <div className="flex justify-between items-center">
                              <h4 className="font-semibold text-[#00cccc]">1. Buscar y Añadir Productos</h4>
                              <Dialog open={isNewProductModalOpen} onOpenChange={setIsNewProductModalOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" className="bg-gray-700 border-gray-600 hover:bg-gray-600 h-8">
                                        <PlusCircle className="mr-2 h-4 w-4" />
                                        Nuevo Producto
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-3xl bg-[#1c1c1c] border-gray-700 text-white">
                                    <DialogHeader>
                                        <DialogTitle className="text-white">Registrar Nuevo Producto</DialogTitle>
                                        <DialogDescription className="text-gray-400">Crea un nuevo producto que no existe en el inventario.</DialogDescription>
                                    </DialogHeader>
                                    <InventarioProductoForm onSubmit={handleSaveNewProduct} isLoading={isSavingNewProduct} className="max-h-[70vh] overflow-y-auto p-1" />
                                </DialogContent>
                               </Dialog>
                            </div>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input placeholder="Buscar producto por nombre o código..." value={productSearchTerm} onChange={e => setProductSearchTerm(e.target.value)} className="pl-8 bg-[#2a2a2a] border-gray-700"/>
                            </div>
                            <ScrollArea className="border rounded-md flex-grow border-gray-700">
                                {filteredProductsForSearch.length > 0 ? (
                                    filteredProductsForSearch.map(p => (
                                        <div key={p.id} className={cn("flex items-center justify-between p-2 hover:bg-gray-800 text-sm border-b border-gray-700 cursor-pointer", selectedProduct?.id === p.id && "bg-[#00cccc]/10")} onClick={() => setSelectedProduct({ ...(p as any), quantityToAdd: 1 })}>
                                            <div><p className="font-semibold">{p.nombre}</p><p className="text-xs text-gray-400">{p.codigo}</p></div>
                                            <Badge variant="secondary" className="bg-gray-700 text-gray-300">{p.stock} en stock</Badge>
                                        </div>
                                    ))
                                ) : (
                                    <div className="p-4 text-center text-sm text-gray-400">
                                        <p>No se encontraron productos.</p>
                                    </div>
                                )}
                            </ScrollArea>
                            {selectedProduct && (
                                <Card className="bg-[#2a2a2a] border-gray-700">
                                    <CardHeader className="p-4">
                                        <CardTitle className="text-base text-white">Añadir: {selectedProduct.nombre}</CardTitle>
                                        <CardDescription className="text-gray-400">Precio unitario de compra: {formatCurrency(selectedProduct.precioCompra || 0)}</CardDescription>
                                    </CardHeader>
                                    <CardContent className="p-4 pt-0">
                                        <div className="space-y-1">
                                            <Label htmlFor="quantity-to-add" className="text-xs text-gray-300">Cantidad a agregar</Label>
                                            <Input id="quantity-to-add" type="number" min="1" value={selectedProduct.quantityToAdd} onChange={e => setSelectedProduct(p => p ? {...p, quantityToAdd: parseInt(e.target.value, 10)} : null)} className="h-9 bg-[#333] border-gray-600"/>
                                        </div>
                                    </CardContent>
                                    <CardFooter className="p-4 pt-0">
                                         <Button className="w-full bg-[#00aaaa] hover:bg-[#008888] text-black" onClick={handleAddProductToPurchase}><PlusCircle className="mr-2 h-4 w-4"/>Añadir a la Compra</Button>
                                    </CardFooter>
                                </Card>
                            )}
                        </div>
                        <div className="flex flex-col mt-6 lg:mt-0">
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="font-semibold text-[#00cccc]">2. Productos en esta Compra</h4>
                                <Badge variant="secondary" className="bg-gray-700 text-gray-300">{purchaseItems.length} ítem(s)</Badge>
                            </div>
                            <ScrollArea className="border rounded-md p-2 flex-grow border-gray-700">
                                {purchaseItems.length === 0 ? (
                                    <div className="h-full flex items-center justify-center text-sm text-gray-400">Agrega productos desde la izquierda.</div>
                                ) : (
                                    <Table>
                                        <TableHeader><TableRow className="border-gray-700 hover:bg-gray-800"><TableHead className="text-white">Producto</TableHead><TableHead className="w-20 text-center text-white">Cant.</TableHead><TableHead className="w-28 text-right text-white">Precio</TableHead><TableHead className="w-8"></TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {purchaseItems.map((item, index) => (
                                                <TableRow key={item.productId} className="border-gray-700 hover:bg-gray-800">
                                                    <TableCell className="font-medium text-xs py-1">{item.productName}</TableCell>
                                                    <TableCell className="text-center py-1">
                                                        <Input type="number" min="1" value={item.quantity} onChange={(e) => setPurchaseItems(prev => prev.map((pi, i) => i === index ? {...pi, quantity: parseInt(e.target.value, 10) || 1} : pi))} className="h-8 text-center bg-[#2a2a2a] border-gray-600"/>
                                                    </TableCell>
                                                    <TableCell className="text-right py-1">
                                                        <Input type="number" min="0" value={item.precioCompra} onChange={(e) => setPurchaseItems(prev => prev.map((pi, i) => i === index ? {...pi, precioCompra: parseFloat(e.target.value) || 0} : pi))} className="h-8 text-right bg-[#2a2a2a] border-gray-600"/>
                                                    </TableCell>
                                                    <TableCell className="py-1">
                                                        <Button variant="ghost" size="icon" className="h-6 w-6 hover:bg-gray-700" onClick={() => setPurchaseItems(p => p.filter((_, i) => i !== index))}>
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
                      <Button variant="outline" onClick={() => setIsNewPurchaseModalOpen(false)} className="bg-gray-700 border-gray-600 hover:bg-gray-600">Cerrar</Button>
                      <Button onClick={handleFinalizePurchase} className="bg-[#00aaaa] hover:bg-[#008888] text-black">Confirmar y Registrar Compra</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Card>
                 <CardHeader>
                    <CardTitle>Historial de Compras</CardTitle>
                    <CardDescription>Lista de todos los movimientos de entrada de stock por compra.</CardDescription>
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
