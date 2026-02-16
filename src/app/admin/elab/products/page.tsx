
"use client";

import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { getProducts, saveProduct, deleteProduct, updateProduct } from '@/lib/actions/elab-products';
import type { ProductData } from '@/lib/schema';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, Edit, Trash2, PlusCircle, Search, Loader2 } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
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
import { DataTableColumnHeader } from '@/components/data-table-column-header';
import { DataTableViewOptions } from '@/components/data-table-view-options';
import { ProductForm } from '@/components/product-form';
import { formatCurrency } from '@/lib/utils';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { AppShell } from '@/components/app-shell';


function AdminProductsPageComponent() {
  const [products, setProducts] = useState<(ProductData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<(ProductData & { id: string }) | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<(ProductData & { id: string }) | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const fetchedProducts = await getProducts();
    setProducts(fetchedProducts || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const openNewForm = () => {
    setEditingProduct(null);
    setIsFormOpen(true);
  };
  
  const openEditForm = (product: ProductData & { id: string }) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  };
  
  const handleFormSubmit = async (data: ProductData) => {
    setIsSaving(true);
    let result;
    if (editingProduct) {
        result = await updateProduct(editingProduct.id, data);
    } else {
        result = await saveProduct(data);
    }
    
    if (result.success || result.id) {
        toast({ title: `Producto ${editingProduct ? 'actualizado' : 'creado'}`, description: `El producto "${data.name}" se ha guardado.`});
        setIsFormOpen(false);
        setEditingProduct(null);
        await fetchProducts();
    } else {
        toast({ title: 'Error', description: result.error || 'No se pudo guardar el producto.', variant: 'destructive'});
    }
    setIsSaving(false);
  };
  
  const handleDeleteConfirm = async () => {
    if (!deletingProduct) return;
    const result = await deleteProduct(deletingProduct.id);
    if(result.success) {
        toast({ title: 'Producto Eliminado', description: `El producto "${deletingProduct.name}" ha sido eliminado.` });
        await fetchProducts();
    } else {
         toast({ title: 'Error', description: result.error, variant: 'destructive' });
    }
    setDeletingProduct(null);
  };

  const uniqueCategories = useMemo(() => [{ label: 'Todas', value: 'all' }, ...Array.from(new Set((products || []).map(p => p.category).filter(Boolean))).map(c => ({ label: c, value: c }))], [products]);
  const uniqueConditions = useMemo(() => [{ label: 'Todas', value: 'all' }, ...Array.from(new Set((products || []).map(p => p.condition).filter(Boolean))).map(c => ({ label: c, value: c }))], [products]);
  const uniqueOrigins = useMemo(() => [{ label: 'Todas', value: 'all' }, ...Array.from(new Set((products || []).map(p => p.origen).filter(Boolean))).map(o => ({ label: o, value: o }))], [products]);
  
  const columns: ColumnDef<ProductData & { id: string }>[] = [
    {
        accessorKey: 'imageUrls',
        header: '',
        cell: ({ row }) => (
            <div className="relative h-10 w-10 rounded-md overflow-hidden border">
                <Image src={row.original.imageUrls?.[0] || 'https://placehold.co/100x100.png'} alt={row.original.name} fill className="object-cover"/>
            </div>
        ),
        enableSorting: false,
        enableHiding: false,
    },
    { accessorKey: 'name', header: ({ column }) => <DataTableColumnHeader column={column} title="Nombre" />, cell: ({ row }) => <Link href={`/elab/${row.original.id}`} className="font-medium hover:underline">{row.original.name}</Link> },
    { accessorKey: 'category', header: ({ column }) => <DataTableColumnHeader column={column} title="Categoría" /> },
    { accessorKey: 'price', header: ({ column }) => <DataTableColumnHeader column={column} title="Precio" />, cell: ({ row }) => formatCurrency(row.original.price) },
    { accessorKey: 'stock', header: ({ column }) => <DataTableColumnHeader column={column} title="Stock" />, cell: ({row}) => <div className="text-center">{row.original.stock}</div> },
    { accessorKey: 'condition', header: ({ column }) => <DataTableColumnHeader column={column} title="Condición" /> },
    { accessorKey: 'origen', header: ({ column }) => <DataTableColumnHeader column={column} title="Origen" /> },
    {
      id: 'actions',
      cell: ({ row }) => {
        const product = row.original;
        return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Abrir menú</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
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
