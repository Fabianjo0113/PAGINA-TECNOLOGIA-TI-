
"use client";

import { useInventory, InventoryProvider } from "@/contexts/inventory-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { PlusCircle, Search, Recycle, Loader2, X, Info, FileUp, FileDown } from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import type { StockMovementData, InventarioEquipoData, InventarioProductoFormValues, InventarioProductoData } from "@/lib/schema";
import { InventarioProductoForm } from "@/components/inventario-producto-form";
import { saveInventarioEquipo, importStockMovements, getInventarioEquipos } from '@/lib/actions';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { Progress } from "@/components/ui/progress";

interface SalvagedItem {
    productId: string;
    productName: string;
    productCode?: string;
    quantity: number;
    observaciones: string;
}

interface ProductWithQuantity extends InventarioProductoData {
  id: string;
  quantity: number;
}

function SalvageStockComponent() {
    const { products, addStockMovement, movements, refreshProducts, refreshMovements } = useInventory();
    const { toast } = useToast();
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [salvageItems, setSalvageItems] = useState<SalvagedItem[]>([]);
    const [productSearchTerm, setProductSearchTerm] = useState('');

    const [isNewProductModalOpen, setIsNewProductModalOpen] = useState(false);
    const [isSavingNewProduct, setIsSavingNewProduct] = useState(false);
    
    const [isImporting, setIsImporting] = useState(false);
    const [importProgress, setImportProgress] = useState(0);
    const [importFileName, setImportFileName] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    const stockInMovements = useMemo(() => 
        (movements || [])
            .filter(m => m.type === 'in' && m.supplier === 'Laboratorio (Recuperado)')
            .map(m => ({ ...m, productName: products.find(p => p.id === m.productId)?.nombre || 'Producto no encontrado' }))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        [movements, products]
    );
    
    const handleAddProductToSalvage = (product: ProductWithQuantity) => {
        setSalvageItems(prev => {
            const existingItemIndex = prev.findIndex(item => item.productId === product.id);
            if (existingItemIndex > -1) {
                const updatedItems = [...prev];
                updatedItems[existingItemIndex].quantity += 1;
                return updatedItems;
            } else {
                return [...prev, {
                    productId: product.id,
                    productName: product.nombre || 'Producto sin nombre',
                    productCode: product.codigo,
                    quantity: 1,
                    observaciones: 'Recuperado de laboratorio',
                }];
            }
        });
    };

    const handleFinalizeSalvage = () => {
        if (salvageItems.length === 0) {
            toast({ title: 'Sin productos', description: 'Agregue al menos un producto recuperado.', variant: 'destructive' });
            return;
        }

        salvageItems.forEach(item => {
            if(item.quantity <= 0) {
                toast({ title: 'Cantidad inválida', description: `La cantidad para ${item.productName} debe ser mayor a cero.`, variant: 'destructive'});
                return;
            }
            addStockMovement({
                productId: item.productId,
                type: 'in',
                quantity: item.quantity,
                observaciones: item.observaciones,
                supplier: 'Laboratorio (Recuperado)',
                date: new Date().toISOString(),
            });
        });
        
        toast({ title: "Repuestos Recuperados Registrados", description: `${salvageItems.length} tipo(s) de repuesto(s) añadido(s) al inventario.` });
        
        setIsModalOpen(false);
        setSalvageItems([]);
        setProductSearchTerm('');
    };
    
    const filteredProductsForSearch = useMemo(() => {
        if (!productSearchTerm) return products;
        return products.filter(product =>
            (product.nombre || '').toLowerCase().includes(productSearchTerm.toLowerCase()) ||
            (product.codigo || '').toLowerCase().includes(productSearchTerm.toLowerCase())
        );
    }, [products, productSearchTerm]);

    const handleSaveNewProduct = async (data: InventarioProductoFormValues) => {
        setIsSavingNewProduct(true);
        const result = await saveInventarioEquipo({ ...data, origen: 'Laboratorio' });
        if (result.id) {
            toast({ title: "Producto Registrado", description: `${data.nombre} ha sido añadido.` });
            setIsNewProductModalOpen(false);
            refreshProducts();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo registrar el producto", variant: "destructive" });
        }
        setIsSavingNewProduct(false);
    };

    const handleExport = () => {
        const templateHeaders = [
            'nombre',
            'description',
            'stock',
            'codigo',
            'categoria',
            'condition',
            'servitag',
            'numeroActivo',
            'imageUrls'
        ];
        const csv = Papa.unparse({
            fields: templateHeaders,
            data: [],
        });
        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        saveAs(blob, 'plantilla_importacion_recuperados.csv');
        toast({ title: "Plantilla de importación descargada", description: "Llena el archivo CSV y úsalo para importar masivamente." });
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setImportFileName(file.name);
        setIsImporting(true);
        setImportProgress(0);

        Papa.parse<any>(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                const inventory = await getInventarioEquipos();
                const inventoryByCode = new Map(inventory.map(p => [p.codigo?.trim().toLowerCase(), p.id]));
                
                const movementsToCreate: Omit<StockMovementData, 'id'>[] = [];
                const productsToCreate: InventarioEquipoData[] = [];
                const productsToUpdate: {id: string, stock: number}[] = [];

                for(const row of results.data) {
                    const stock = parseInt(row.stock, 10);
                    if (isNaN(stock) || stock <= 0) continue;

                    const code = row.codigo?.trim().toLowerCase();
                    let productId = code ? inventoryByCode.get(code) : undefined;
                    
                    if (productId) { // Product exists
                        productsToUpdate.push({ id: productId, stock });
                    } else { // Product needs to be created
                         const newProduct: InventarioEquipoData = {
                            nombre: row.nombre,
                            description: row.description || '',
                            stock: 0, // Will be updated by movement
                            codigo: row.codigo || `REC-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                            categoria: row.categoria || 'Recuperado',
                            condition: (row.condition === 'Nuevo' || row.condition === 'Reacondicionado') ? row.condition : 'Reacondicionado',
                            servitag: row.servitag || '',
                            numeroActivo: row.numeroActivo || '',
                            imageUrls: row.imageUrls ? row.imageUrls.split(',').map((url: string) => url.trim()) : [],
                            origen: 'Laboratorio'
                        };
                        productsToCreate.push(newProduct);
                    }
                }

                try {
                    // Step 1: Create new products and get their IDs
                    for (const productData of productsToCreate) {
                        const result = await saveInventarioEquipo(productData);
                        if (result.id) {
                            movementsToCreate.push({
                                productId: result.id,
                                type: 'in',
                                quantity: parseInt(results.data.find(r => r.nombre === productData.nombre)?.stock || '0', 10),
                                observaciones: `Importación masiva de recuperados.`,
                                supplier: 'Laboratorio (Recuperado)',
                                date: new Date().toISOString(),
                            });
                        }
                    }

                    // Step 2: Prepare movements for existing products
                    for (const productUpdate of productsToUpdate) {
                         movementsToCreate.push({
                            productId: productUpdate.id,
                            type: 'in',
                            quantity: productUpdate.stock,
                            observaciones: `Importación masiva de recuperados.`,
                            supplier: 'Laboratorio (Recuperado)',
                            date: new Date().toISOString(),
                        });
                    }

                    // Step 3: Batch-import all stock movements
                    if (movementsToCreate.length > 0) {
                        const result = await importStockMovements(movementsToCreate);
                        if(result.success) {
                            toast({ title: "Importación Completa", description: `${result.count || 0} movimientos de recuperación fueron importados.` });
                            await refreshProducts();
                            await refreshMovements();
                        } else {
                            throw new Error(result.error || "Error al importar movimientos de stock.");
                        }
                    } else {
                        toast({title: "Nada que importar", description: "No se encontraron productos válidos para importar en el archivo.", variant: 'default'});
                    }

                } catch(error: any) {
                    toast({ title: "Error de Importación", description: error.message || "No se pudo procesar el archivo.", variant: "destructive" });
                } finally {
                    setImportProgress(100);
                    setTimeout(() => setIsImporting(false), 1500);
                }
            },
            error: (error: Error) => {
                toast({ title: "Error al leer archivo", description: error.message, variant: "destructive" });
                setIsImporting(false);
            }
        });

        if (event.target) event.target.value = '';
    };

    return (
        <div className="space-y-8">
             <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight">Repuestos Recuperados</h1>
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Info className="h-5 w-5 text-muted-foreground" />
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Repuestos Recuperados</DialogTitle>
                                <DialogDescription>
                                    Esta sección te permite reingresar al inventario aquellas piezas o componentes que han sido recuperados de equipos dañados en el laboratorio. A diferencia de una compra, este proceso no requiere proveedor ni factura.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter><DialogClose asChild><Button type="button">Cerrar</Button></DialogClose></DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
                <div className="flex w-full sm:w-auto gap-2">
                    <Button onClick={handleImportClick} variant="outline"><FileUp className="mr-2 h-4 w-4"/>Importar</Button>
                    <Button onClick={handleExport} variant="outline"><FileDown className="mr-2 h-4 w-4"/>Exportar Plantilla</Button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
                     <Dialog open={isModalOpen} onOpenChange={(isOpen) => {
                        if(!isOpen) {
                            setSalvageItems([]);
                            setProductSearchTerm('');
                        }
                        setIsModalOpen(isOpen)
                     }}>
                        <DialogTrigger asChild>
                             <Button size="lg"><Recycle className="mr-2 h-5 w-5"/> Registrar Recuperación</Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-6xl h-[80vh] flex flex-col">
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2"><Recycle className="h-6 w-6 text-primary"/>Registrar Repuestos Recuperados</DialogTitle>
                                <DialogDescription>Haz clic en un producto de la izquierda para añadirlo a la lista de recuperación.</DialogDescription>
                            </DialogHeader>
                            <div className="flex-grow grid md:grid-cols-2 gap-6 overflow-hidden pt-4">
                                <div className="flex flex-col gap-4 overflow-hidden">
                                    <div className="flex justify-between items-center">
                                        <h4 className="font-semibold text-primary">1. Buscar y Añadir Productos</h4>
                                        <Dialog open={isNewProductModalOpen} onOpenChange={setIsNewProductModalOpen}>
                                            <DialogTrigger asChild>
                                                <Button variant="outline" size="sm">
                                                    <PlusCircle className="mr-2 h-4 w-4" />
                                                    Nuevo Producto
                                                </Button>
                                            </DialogTrigger>
                                            <DialogContent className="max-w-3xl">
                                                <DialogHeader>
                                                    <DialogTitle>Registrar Nuevo Producto Recuperado</DialogTitle>
                                                    <DialogDescription>Crea un nuevo producto que no existe en el inventario.</DialogDescription>
                                                </DialogHeader>
                                                <InventarioProductoForm onSubmit={handleSaveNewProduct} isLoading={isSavingNewProduct} className="max-h-[70vh] overflow-y-auto p-1" />
                                            </DialogContent>
                                        </Dialog>
                                    </div>
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input placeholder="Buscar por nombre o código..." value={productSearchTerm} onChange={e => setProductSearchTerm(e.target.value)} className="pl-8"/>
                                    </div>
                                    <ScrollArea className="border rounded-md flex-grow">
                                        <div className="p-1">
                                            {filteredProductsForSearch.length > 0 ? (
                                                filteredProductsForSearch.map(p => (
                                                    <div key={p.id} className={cn("flex items-center justify-between p-2 hover:bg-muted/50 text-sm border-b cursor-pointer")} onClick={() => handleAddProductToSalvage(p as ProductWithQuantity)}>
                                                        <div>
                                                            <p className="font-semibold">{p.nombre}</p>
                                                            <p className="text-xs text-muted-foreground">{p.codigo}</p>
                                                        </div>
                                                        <Badge variant="secondary">{p.stock} en stock</Badge>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="p-4 text-center text-sm text-muted-foreground">No se encontraron productos.</div>
                                            )}
                                        </div>
                                    </ScrollArea>
                                </div>
                                <div className="flex flex-col gap-4 overflow-hidden">
                                    <div className="flex justify-between items-center">
                                        <h4 className="font-semibold text-primary">2. Productos a Registrar</h4>
                                        <Badge variant="secondary">{salvageItems.length} ítem(s)</Badge>
                                    </div>
                                    <ScrollArea className="border rounded-md flex-grow">
                                        <Table>
                                            <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="w-24 text-center">Cantidad</TableHead><TableHead className="w-8"></TableHead></TableRow></TableHeader>
                                            <TableBody>
                                                {salvageItems.length === 0 ? (
                                                    <TableRow><TableCell colSpan={3} className="h-24 text-center text-sm text-muted-foreground">Agrega productos desde la izquierda.</TableCell></TableRow>
                                                ) : (
                                                    salvageItems.map((item, index) => (
                                                        <TableRow key={item.productId}>
                                                            <TableCell className="font-medium text-xs py-1 align-top">
                                                                {item.productName}
                                                                <Textarea 
                                                                    placeholder="Observaciones..."
                                                                    value={item.observaciones}
                                                                    onChange={(e) => setSalvageItems(prev => prev.map((pi, i) => i === index ? {...pi, observaciones: e.target.value} : pi))}
                                                                    className="h-12 mt-1 text-xs"
                                                                />
                                                            </TableCell>
                                                            <TableCell className="text-center py-1 align-top">
                                                                <Input type="number" min="1" value={item.quantity} onChange={(e) => setSalvageItems(prev => prev.map((pi, i) => i === index ? {...pi, quantity: parseInt(e.target.value, 10) || 1} : pi))} className="h-8 text-center"/>
                                                            </TableCell>
                                                            <TableCell className="py-1 align-top">
                                                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setSalvageItems(p => p.filter((_, i) => i !== index))}>
                                                                    <X className="h-4 w-4"/>
                                                                </Button>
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
                              <Button onClick={handleFinalizeSalvage}>Confirmar y Registrar Recuperación</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </header>
            
            <Card>
                 <CardHeader>
                    <CardTitle>Historial de Repuestos Recuperados</CardTitle>
                    <CardDescription>Lista de todos los movimientos de entrada por recuperación.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Fecha</TableHead>
                                <TableHead>Producto</TableHead>
                                <TableHead>Observaciones</TableHead>
                                <TableHead className="text-right">Cantidad Recuperada</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {stockInMovements.length > 0 ? (
                                stockInMovements.map(mov => (
                                <TableRow key={mov.id}>
                                    <TableCell>{format(new Date(mov.date), "dd/MM/yyyy")}</TableCell>
                                    <TableCell className="font-medium">{mov.productName}</TableCell>
                                    <TableCell className="text-xs text-muted-foreground">{mov.observaciones}</TableCell>
                                    <TableCell className="text-right"><Badge variant="secondary" className="text-emerald-600 bg-emerald-100">+{mov.quantity}</Badge></TableCell>
                                </TableRow>
                                ))
                            ) : ( <TableRow><TableCell colSpan={4} className="h-24 text-center">No hay repuestos recuperados registrados.</TableCell></TableRow> )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            <Dialog open={isImporting}>
              <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton>
                <DialogHeader>
                  <DialogTitle>Importando Archivo</DialogTitle>
                  <DialogDescription>
                    Procesando <span className="font-semibold text-primary">{importFileName}</span>... por favor espere.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2 py-4">
                  <Progress value={importProgress} className="w-full" />
                  <p className="text-sm text-muted-foreground text-center">{Math.round(importProgress)}%</p>
                </div>
              </DialogContent>
            </Dialog>
        </div>
    );
}

export default function SalvageStockPage() {
    return (
        <InventoryProvider>
            <SalvageStockComponent />
        </InventoryProvider>
    );
}
