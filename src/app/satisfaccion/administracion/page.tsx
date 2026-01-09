
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { EncuestaPreguntaSchema, type EncuestaPreguntaData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { getEncuestaPreguntas, saveEncuestaPregunta, updateEncuestaPregunta, deleteEncuestaPregunta } from '@/lib/actions/surveys';
import { getUsers } from '@/lib/actions/users';
import { Loader2, PlusCircle, Edit, Trash2, Users } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { UserProfileData } from '@/lib/schema';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';

const getInitials = (name: string | null | undefined) => {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

// Component for managing survey questions
function GestionPreguntas() {
    const { toast } = useToast();
    const [preguntas, setPreguntas] = useState<(EncuestaPreguntaData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [itemToDelete, setItemToDelete] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const form = useForm<EncuestaPreguntaData>({
        resolver: zodResolver(EncuestaPreguntaSchema),
        defaultValues: {
            texto: '',
            aplicativo: '',
            categoria: 'Servicio',
            semestre: '',
            activa: true,
        },
    });

    const fetchPreguntas = async () => {
        setLoading(true);
        const data = await getEncuestaPreguntas();
        setPreguntas(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchPreguntas();
    }, []);

    const onSubmit = async (data: EncuestaPreguntaData) => {
        setIsSaving(true);
        
        const result = editingId
            ? await updateEncuestaPregunta(editingId, data)
            : await saveEncuestaPregunta(data);

        if (result.success || result.id) {
            toast({
                title: `Pregunta ${editingId ? 'actualizada' : 'guardada'}`,
                description: `La pregunta ha sido ${editingId ? 'actualizada' : 'guardada'} con éxito.`,
            });
            form.reset({ texto: '', aplicativo: '', categoria: 'Servicio', semestre: '', activa: true });
            setEditingId(null);
            await fetchPreguntas();
        } else {
            toast({
                title: "Error",
                description: result.error || "No se pudo guardar la pregunta.",
                variant: "destructive",
            });
        }
        setIsSaving(false);
    };

    const handleEdit = (pregunta: EncuestaPreguntaData & { id: string }) => {
        setEditingId(pregunta.id);
        form.reset(pregunta);
        window.scrollTo(0, 0);
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        form.reset({ texto: '', aplicativo: '', categoria: 'Servicio', semestre: '', activa: true });
    };
    
    const handleDelete = async () => {
        if (!itemToDelete) return;
        setIsDeleting(true);
        const result = await deleteEncuestaPregunta(itemToDelete);
        if (result.success) {
            toast({ title: "Pregunta eliminada", description: "La pregunta ha sido eliminada con éxito." });
            await fetchPreguntas();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
        setIsDeleting(false);
        setItemToDelete(null);
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>{editingId ? 'Editar Pregunta' : 'Añadir Nueva Pregunta'}</CardTitle>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                             <FormField control={form.control} name="texto" render={({ field }) => (
                                <FormItem><FormLabel>Texto de la pregunta</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField control={form.control} name="aplicativo" render={({ field }) => (
                                    <FormItem><FormLabel>Aplicativo relacionado (Opcional)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="categoria" render={({ field }) => (
                                    <FormItem><FormLabel>Categoría</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                            <SelectContent>{['Servicio', 'Aplicativo', 'Infraestructura'].map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}</SelectContent>
                                        </Select>
                                    <FormMessage /></FormItem>
                                )} />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                 <FormField control={form.control} name="semestre" render={({ field }) => (
                                    <FormItem><FormLabel>Semestre activo (Ej: 2025-2)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="activa" render={({ field }) => (
                                    <FormItem className="flex flex-col pt-2"><FormLabel>¿Activa para encuesta?</FormLabel><FormControl><div className="flex items-center space-x-2 pt-2"><Switch checked={field.value} onCheckedChange={field.onChange} /> <span>{field.value ? 'Sí' : 'No'}</span></div></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                            <div className="flex justify-end gap-2 pt-4">
                                {editingId && <Button type="button" variant="outline" onClick={handleCancelEdit}>Cancelar</Button>}
                                <Button type="submit" disabled={isSaving}>
                                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                                    {editingId ? 'Actualizar Pregunta' : 'Guardar Pregunta'}
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Listado de Preguntas</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? <div className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div> : (
                        <ul className="space-y-3">
                            {preguntas.map(p => (
                                <li key={p.id} className="border p-4 rounded-md flex justify-between items-center hover:bg-muted/50">
                                    <div>
                                        <p className="font-semibold">{p.texto}</p>
                                        <p className="text-sm text-muted-foreground">
                                            Categoría: {p.categoria} | Semestre: {p.semestre || 'N/A'} | Activa: {p.activa ? 'Sí' : 'No'}
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="outline" size="sm" onClick={() => handleEdit(p)}><Edit className="h-4 w-4 mr-1"/> Editar</Button>
                                        <Button variant="destructive" size="sm" onClick={() => setItemToDelete(p.id)}><Trash2 className="h-4 w-4 mr-1"/> Eliminar</Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
            <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                        <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará la pregunta permanentemente.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
                            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Eliminar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

// Component for managing users (simplified from /admin/users)
function GestionUsuarios() {
    const [users, setUsers] = useState<UserProfileData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchUsers() {
            setLoading(true);
            const userList = await getUsers();
            setUsers(userList);
            setLoading(false);
        }
        fetchUsers();
    }, []);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Listado de Usuarios Registrados</CardTitle>
                <CardDescription>Visualiza los usuarios que pueden participar en las encuestas.</CardDescription>
            </CardHeader>
            <CardContent>
                 {loading ? <div className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div> : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                            <TableHead>Usuario</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Cargo</TableHead>
                            <TableHead>Fecha de Registro</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.map(user => (
                            <TableRow key={user.id}>
                                <TableCell>
                                <div className="flex items-center gap-3">
                                    <Avatar>
                                    <AvatarImage src={user.photoURL ?? undefined} />
                                    <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                                    </Avatar>
                                    <span className="font-medium">{user.displayName || 'N/A'}</span>
                                </div>
                                </TableCell>
                                <TableCell>{user.email}</TableCell>
                                <TableCell>{user.cargo ? <Badge variant="secondary">{user.cargo}</Badge> : 'N/A'}</TableCell>
                                <TableCell>{user.createdAt ? format(new Date(user.createdAt), "dd 'de' MMM, yyyy", { locale: es }) : 'N/A'}</TableCell>
                            </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                 )}
            </CardContent>
        </Card>
    );
}


function AdministracionEncuestaPageComponent() {
  return (
    <div className="w-full space-y-6">
        <PageHeader 
            title="Administración de Encuestas"
            description="Gestiona las preguntas de la encuesta y visualiza los usuarios registrados."
        />

        <Tabs defaultValue="preguntas" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="preguntas">Gestionar Preguntas</TabsTrigger>
                <TabsTrigger value="usuarios">Gestionar Usuarios</TabsTrigger>
            </TabsList>
            <TabsContent value="preguntas" className="mt-4">
                <GestionPreguntas />
            </TabsContent>
            <TabsContent value="usuarios" className="mt-4">
                <GestionUsuarios />
            </TabsContent>
        </Tabs>
    </div>
  );
}


export default function AdministracionEncuestaPage() {
    return (
        <AppShell>
            <AdministracionEncuestaPageComponent />
        </AppShell>
    );
}
