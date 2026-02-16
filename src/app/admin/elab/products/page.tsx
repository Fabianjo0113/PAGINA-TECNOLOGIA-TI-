
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getProducts, deleteProduct, saveProduct, updateProduct } from '@/lib/actions/elab-products';
import type { ProductData } from '@/lib/schema';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
  type SortingState,
  type ColumnFiltersState,
  type RowSelectionState,
  type VisibilityState,
} from '@tanstack/react-table';
import { MoreHorizontal, PlusCircle, Trash2, Edit, Download, Upload, Search, Loader2, ShoppingCart } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { formatCurrency } from '@/lib/utils';
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { DataTableViewOptions } from '@/components/ui/data-table-view-options';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { ProductForm } from '@/components/product-form';
import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/app-shell';

function AdminProductsPageComponent() {
  const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [globalFilter, setGlobalFilter] = useState('');
  const { toast } = useToast();
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingProduct, setEditingProduct] = useState<(ProductData & { id: string }) | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<(ProductData & { id: string }) | null>(null);

  const { userProfile } = useAuth();


  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
        const data = await getProducts();
        
        if (userProfile?.role?.includes('telecom_admin')) {
            setProducts((data || []).filter(p => p.category === 'Telecomunicaciones'));
        } else if (userProfile?.role?.includes('insumos_admin')) {
            setProducts((data || []).filter(p => p.category === 'Insumos'));
        } else if (userProfile?.role?.includes('admin') || userProfile?.role?.includes('tienda_admin')) {
            setProducts(data || []);
        } else {
            setProducts([]); // Default to empty if no specific role matches
        }

    } catch (error) {
        console.error("Failed to fetch products:", error);
        toast({ title: "Error", description: "No se pudieron cargar los productos.", variant: "destructive" });
        setProducts([]);
    } finally {
        setLoading(false);
    }
  }, [toast, userProfile]);

  useEffect(() => {
    if(userProfile){
      fetchProducts();
    }
  }, [fetchProducts, userProfile]);
  
  const handleFormSubmit = async (data: ProductData) => {
    setIsSaving(true);
    
    let result;
    if (editingProduct) {
        result = await updateProduct(editingProduct.id, data);
    } else {
        result = await saveProduct(data);
    }
    
    setIsSaving(false);

    if (result?.success || result?.id) {
        setIsFormOpen(false);
        setEditingProduct(null);
        toast({
            title: `Producto ${editingProduct ? 'Actualizado' : 'Creado'}`,
            description: `El producto "${data.name}" ha sido guardado exitosamente.`,
        });
        fetchProducts(); // Refresh the table
    } else {
        toast({
            title: `Error al ${editingProduct ? 'Actualizar' : 'Guardar'}`,
            description: result?.error || "No se pudo procesar la solicitud.",
            variant: "destructive",
        });
    }
  };


  const handleDeleteConfirm = async () => {
    if (!deletingProduct) return;
    
    const result = await deleteProduct(deletingProduct.id);
    if (result.success) {
      toast({ title: "Producto Eliminado", description: "El producto ha sido eliminado correctamente." });
      fetchProducts();
    } else {
      toast({ title: "Error", description: result.error || "No se pudo eliminar el producto.", variant: "destructive" });
    }
    setDeletingProduct(null);
  };
  
  const uniqueCategories = useMemo(() => [{ label: 'Todas', value: 'all' }, ...Array.from(new Set((products || []).map(p => p.category).filter(Boolean))).map(c => ({ label: c, value: c }))], [products]);
  const uniqueConditions = useMemo(() => [{ label: 'Todas', value: 'all' }, ...Array.from(new Set((products || []).map(p => p.condition).filter(Boolean))).map(c => ({ label: c, value: c }))], [products]);
  const uniqueOrigins = useMemo(() => [{ label: 'Todos', value: 'all' }, ...Array.from(new Set((products || []).map(p => p.origen).filter(Boolean))).map(o => ({ label: o, value: o }))], [products]);
  
  const openEditForm = (product: ProductData & { id: string }) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  };
  
  const openNewForm = () => {
    setEditingProduct(null);
    setIsFormOpen(true);
  };

  const columns: ColumnDef<ProductData & { id: string }>[] = [
    {
        id: 'select',
        header: ({ table }) => (<Checkbox checked={table.getIsAllPageRowsSelected()} onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)} aria-label="Select all"/>),
        cell: ({ row }) => (<Checkbox checked={row.getIsSelected()} onCheckedChange={(value) => row.toggleSelected(!!value)} aria-label="Select row"/>),
        enableSorting: false,
        enableHiding: false,
    },
    {
      accessorKey: 'imageUrls',
      header: '',
      cell: ({ row }) => (
        <Image
          src={row.original.imageUrls?.[0] || 'https://picsum.photos/seed/product/400/400'}
          alt={row.original.name}
          width={40}
          height={40}
          className="rounded-md object-cover"
          onError={(e) => { e.currentTarget.src = 'https://picsum.photos/seed/error/400/400'; }}
        />
      ),
      enableSorting: false,
    },
    { accessorKey: 'name', header: ({ column }) => <DataTableColumnHeader column={column} title="Nombre" /> },
    { accessorKey: 'category', header: ({ column }) => <DataTableColumnHeader column={column} title="Categoría" /> },
    { accessorKey: 'origen', header: ({ column }) => <DataTableColumnHeader column={column} title="Origen" /> },
    { accessorKey: 'price', header: ({ column }) => <DataTableColumnHeader column={column} title="Precio" />, cell: ({ row }) => formatCurrency(row.getValue('price')) },
    { accessorKey: 'stock', header: ({ column }) => <DataTableColumnHeader column={column} title="Stock" /> },
    { accessorKey: 'condition', header: ({ column }) => <DataTableColumnHeader column={column} title="Condición" />, cell: ({ row }) => <Badge variant="outline">{row.getValue('condition')}</Badge> },
    {
      id: 'actions',
      cell: ({ row }) => {
        const product = row.original;
        return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => openEditForm(product)}><Edit className="mr-2 h-4 w-4" />Editar</DropdownMenuItem>
                 <DropdownMenuItem onClick={() => setDeletingProduct(product)} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" />Eliminar</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
        );
      },
    },
  ];

  const table = useReactTable({
    data: products,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    state: { sorting, columnFilters, columnVisibility, rowSelection, globalFilter },
  });

  return (
    <div className="w-full space-y-6">
       <PageHeader title="Gestión de Productos" description="Añade, edita y elimina productos de la tienda e-lab.">
          <Button onClick={openNewForm} className="bg-[#2a2a2a] text-white hover:bg-gray-700">
              <PlusCircle className="mr-2 h-4 w-4" />Agregar Producto
          </Button>
      </PageHeader>
      
      <Card>
        <CardHeader className="p-4">
           <div className="flex flex-wrap items-center gap-2">
               <div className="relative flex-1 min-w-[200px] sm:min-w-[250px]"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Buscar..." value={globalFilter} onChange={(event) => setGlobalFilter(event.target.value)} className="pl-10 h-9 w-full" /></div>
                <div className="w-auto min-w-[150px]">
                  <Select value={(table.getColumn('category')?.getFilterValue() as string) ?? 'all'} onValueChange={(value) => table.getColumn('category')?.setFilterValue(value === 'all' ? null : value)}>
                    <SelectTrigger className="h-9"><SelectValue placeholder="Categoría" /></SelectTrigger>
                    <SelectContent>{uniqueCategories.map(cat => <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="w-auto min-w-[150px]">
                  <Select value={(table.getColumn('condition')?.getFilterValue() as string) ?? 'all'} onValueChange={(value) => table.getColumn('condition')?.setFilterValue(value === 'all' ? null : value)}>
                    <SelectTrigger className="h-9"><SelectValue placeholder="Condición" /></SelectTrigger>
                    <SelectContent>{uniqueConditions.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="w-auto min-w-[150px]">
                  <Select value={(table.getColumn('origen')?.getFilterValue() as string) ?? 'all'} onValueChange={(value) => table.getColumn('origen')?.setFilterValue(value === 'all' ? null : value)}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Origen" /></SelectTrigger>
                      <SelectContent>{uniqueOrigins.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="ml-auto">
                    <DataTableViewOptions table={table} />
                </div>
            </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="table-responsive">
            <Table>
              <TableHeader>{table.getHeaderGroups().map((headerGroup) => (<TableRow key={headerGroup.id}>{headerGroup.headers.map((header) => (<TableHead key={header.id}>{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</TableHead>))}</TableRow>))}</TableHeader>
              <TableBody>
                {loading ? (
                    <TableRow><TableCell colSpan={columns.length} className="h-24 text-center">Cargando...</TableCell></TableRow>
                ) : table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (<TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>{row.getVisibleCells().map((cell) => (<TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>))}</TableRow>))
                ) : (
                  <TableRow><TableCell colSpan={columns.length} className="h-24 text-center">No se encontraron productos.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="flex items-center justify-between py-4">
            <div className="text-sm text-muted-foreground">
                {table.getFilteredSelectedRowModel().rows.length} de{" "}
                {table.getFilteredRowModel().rows.length} fila(s) seleccionadas.
            </div>
             <div className="flex items-center space-x-2">
                  <Select
                      value={`${table.getState().pagination.pageSize}`}
                      onValueChange={(value) => {
                          table.setPageSize(Number(value))
                      }}
                  >
                      <SelectTrigger className="h-8 w-[120px]"><SelectValue placeholder={`${table.getState().pagination.pageSize} por página`} /></SelectTrigger>
                      <SelectContent side="top">
                          {[10, 25, 50, 100].map((pageSize) => (
                              <SelectItem key={pageSize} value={`${pageSize}`}>{`${pageSize} por página`}</SelectItem>
                          ))}
                      </SelectContent>
                  </Select>
                 <div className="text-sm text-muted-foreground">
                   Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}
                </div>
                <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button>
                <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Siguiente</Button>
            </div>
        </CardFooter>
      </Card>
      
       <Dialog open={isFormOpen} onOpenChange={(isOpen) => { if (!isOpen) setEditingProduct(null); setIsFormOpen(isOpen); }}>
          <DialogContent className="max-w-4xl max-h-[90vh]">
             <DialogHeader>
                <DialogTitle>{editingProduct ? 'Editar Producto' : 'Crear Nuevo Producto'}</DialogTitle>
                <DialogDescription>Rellena los detalles del producto para la tienda e-lab.</DialogDescription>
            </DialogHeader>
             <ProductForm 
                  onSubmit={handleFormSubmit}
                  isLoading={isSaving}
                  initialData={editingProduct || undefined}
                  isEditing={!!editingProduct}
              />
          </DialogContent>
      </Dialog>
      <AlertDialog open={!!deletingProduct} onOpenChange={() => setDeletingProduct(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>Esta acción no se puede deshacer. Esto eliminará permanentemente el producto "{deletingProduct?.name}".</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm}>Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function AdminProductsPage() {
    return (
        <AppShell>
            <AdminProductsPageComponent />
        </AppShell>
    )
}
