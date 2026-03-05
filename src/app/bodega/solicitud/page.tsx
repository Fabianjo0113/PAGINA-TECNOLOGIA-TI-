
"use client";

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, ShoppingCart, Trash2, Loader2, Send } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { useToast } from "@/hooks/use-toast";
import { getBodegaItems, saveSolicitudBodega } from '@/lib/actions';
import { useAuth } from '@/hooks/use-auth';
import type { BodegaItemData, SolicitudBodegaItem } from '@/lib/schema';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { useRouter } from 'next/navigation';

interface RequestItem extends SolicitudBodegaItem {
    stock: number;
}

function SolicitudBodegaPageComponent() {
    const { userProfile } = useAuth();
    const { toast } = useToast();
    const router = useRouter();

    const [availableItems, setAvailableItems] = useState<(BodegaItemData & { id: string })[]>([]);
    const [requestItems, setRequestItems] = useState<RequestItem[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [observaciones, setObservaciones] = useState('');
    const [loadingItems, setLoadingItems] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const fetchItems = async () => {
            if (!userProfile?.regional) return;
            setLoadingItems(true);
            const items = await getBodegaItems({ userRegional: userProfile.regional, isAdmin: false });
            setAvailableItems(items.filter(item => item.stock > 0));
            setLoadingItems(false);
        };

        if (userProfile) {
            fetchItems();
        }
    }, [userProfile]);

    const filteredItems = useMemo(() => {
        if (!searchTerm) return availableItems;
        return availableItems.filter(item =>
            item.nombre.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [searchTerm, availableItems]);

    const handleAddItem = (item: BodegaItemData & { id: string }) => {
        setRequestItems(prev => {
            const existingItem = prev.find(i => i.itemId === item.id);
            if (existingItem) {
                return prev.map(i =>
                    i.itemId === item.id ? { ...i, cantidadSolicitada: Math.min(i.cantidadSolicitada + 1, item.stock) } : i
                );
            }
            return [...prev, { itemId: item.id, itemName: item.nombre, cantidadSolicitada: 1, stock: item.stock }];
        });
    };

    const handleUpdateQuantity = (itemId: string, quantity: number, stock: number) => {
        setRequestItems(prev => prev.map(item =>
            item.itemId === itemId ? { ...item, cantidadSolicitada: Math.max(1, Math.min(quantity, stock)) } : item
        ));
    };

    const handleRemoveItem = (itemId: string) => {
        setRequestItems(prev => prev.filter(item => item.itemId !== itemId));
    };

    const handleSubmit = async () => {
        if (!userProfile) {
            toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
            return;
        }
        if (requestItems.length === 0) {
            toast({ title: "Error", description: "Debes agregar al menos un artículo a tu solicitud.", variant: "destructive" });
            return;
        }

        setIsSubmitting(true);
        const result = await saveSolicitudBodega({
            solicitanteId: userProfile.id!,
            solicitanteNombre: userProfile.displayName!,
            regional: userProfile.regional!,
            centroCosto: userProfile.dependencia,
            observacionesSolicitante: observaciones,
            items: requestItems.map(({ stock, ...item }) => item), // Remove 'stock' before saving
        });
        setIsSubmitting(false);

        if (result.success) {
            toast({ title: "Solicitud Enviada", description: "Tu solicitud ha sido registrada y está pendiente de aprobación." });
            setRequestItems([]);
            setObservaciones('');
            router.push('/bodega/mis-solicitudes'); // Redirect to their requests page
        } else {
            toast({ title: "Error al enviar", description: result.error || "No se pudo guardar la solicitud.", variant: "destructive" });
        }
    };

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Nueva Solicitud de Bodega"
                description={`Realiza un pedido de artículos para la bodega de la regional: ${userProfile?.regional || '...'}`}
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <Card>
                    <CardHeader>
                        <CardTitle>1. Buscar y Añadir Artículos</CardTitle>
                        <Input 
                            placeholder="Buscar por nombre..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-96">
                            {loadingItems ? <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin"/></div> :
                                filteredItems.length > 0 ? (
                                    <Table>
                                        <TableHeader><TableRow><TableHead>Artículo</TableHead><TableHead className="text-right">Stock</TableHead><TableHead></TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {filteredItems.map(item => (
                                                <TableRow key={item.id}>
                                                    <TableCell className="font-medium">{item.nombre}</TableCell>
                                                    <TableCell className="text-right">{item.stock}</TableCell>
                                                    <TableCell className="text-right">
                                                        <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => handleAddItem(item)}>
                                                            <PlusCircle className="h-4 w-4"/>
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                ) : (
                                    <p className="text-sm text-muted-foreground text-center py-8">No se encontraron artículos disponibles.</p>
                                )
                            }
                        </ScrollArea>
                    </CardContent>
                </Card>
                <Card className="lg:sticky top-20">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><ShoppingCart /> 2. Mi Solicitud</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-64">
                            {requestItems.length > 0 ? (
                                <Table>
                                    <TableHeader><TableRow><TableHead>Artículo</TableHead><TableHead className="text-right w-24">Cantidad</TableHead><TableHead></TableHead></TableRow></TableHeader>
                                    <TableBody>
                                        {requestItems.map(item => (
                                            <TableRow key={item.itemId}>
                                                <TableCell className="font-medium">{item.itemName}</TableCell>
                                                <TableCell>
                                                    <Input 
                                                        type="number" 
                                                        value={item.cantidadSolicitada} 
                                                        onChange={(e) => handleUpdateQuantity(item.itemId, parseInt(e.target.value, 10), item.stock)}
                                                        className="h-8 text-center"
                                                        min={1}
                                                        max={item.stock}
                                                    />
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => handleRemoveItem(item.itemId)}>
                                                        <Trash2 className="h-4 w-4"/>
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <div className="text-sm text-muted-foreground text-center py-16">
                                    <p>Añade artículos desde la lista de la izquierda.</p>
                                </div>
                            )}
                        </ScrollArea>
                        <div className="mt-4">
                            <Textarea 
                                placeholder="Observaciones o justificación de la solicitud (opcional)..."
                                value={observaciones}
                                onChange={(e) => setObservaciones(e.target.value)}
                            />
                        </div>
                    </CardContent>
                    <CardFooter>
                         <Button className="w-full" onClick={handleSubmit} disabled={isSubmitting || requestItems.length === 0}>
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Send className="mr-2 h-4 w-4"/>}
                            Enviar Solicitud
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}

export default function SolicitudBodegaPage() {
    return (
        <AppShell>
            <SolicitudBodegaPageComponent />
        </AppShell>
    )
}
