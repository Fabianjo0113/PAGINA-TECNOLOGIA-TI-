
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, Shield, User, Users, Edit, Loader2, PlusCircle } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { getRolesAndPermissions, getUsers, updateUserProfileByAdmin, updateRolePermissions, saveRole } from '@/lib/actions';
import type { RoleData, Permission, UserProfileData } from '@/lib/schema';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogClose, DialogFooter } from '@/components/ui/dialog';
import { PermissionsForm } from '@/components/permissions-form';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const NewRoleSchema = z.object({
  id: z.string().min(3, "El ID debe tener al menos 3 caracteres.").regex(/^[a-z0-9_]+$/, "Solo letras minúsculas, números y guiones bajos."),
  name: z.string().min(3, "El nombre es requerido."),
  description: z.string().min(1, "La descripción es requerida."),
});
type NewRoleFormValues = z.infer<typeof NewRoleSchema>;

function NewRoleDialog({ open, onOpenChange, onRoleCreated }: { open: boolean, onOpenChange: (open: boolean) => void, onRoleCreated: () => void }) {
    const [isSaving, setIsSaving] = useState(false);
    const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
    const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
    const { toast } = useToast();

    const form = useForm<NewRoleFormValues>({
        resolver: zodResolver(NewRoleSchema),
        defaultValues: { id: '', name: '', description: '' },
    });
    
    useEffect(() => {
        async function fetchPermissions() {
            if(open) {
                const { permissions } = await getRolesAndPermissions();
                setAllPermissions(permissions);
            }
        }
        fetchPermissions();
    }, [open]);

    const handleSaveRole = async (data: NewRoleFormValues) => {
        setIsSaving(true);
        const newRole: RoleData = { ...data, permissions: selectedPermissions };
        const result = await saveRole(newRole);
        setIsSaving(false);

        if (result.success) {
            toast({ title: "Rol Creado", description: `El rol "${data.name}" ha sido creado.` });
            onRoleCreated();
            onOpenChange(false);
            form.reset();
            setSelectedPermissions([]);
        } else {
            toast({ title: "Error", description: result.error || "No se pudo crear el rol.", variant: "destructive" });
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl p-0">
                <DialogHeader className="bg-primary text-primary-foreground p-4 rounded-t-lg">
                    <DialogTitle>Crear Nuevo Rol</DialogTitle>
                    <DialogDescription className="text-primary-foreground/80">Define los detalles y permisos para el nuevo rol.</DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-h-[70vh] overflow-y-auto p-6">
                    <Form {...form}>
                        <form id="new-role-form" onSubmit={form.handleSubmit(handleSaveRole)} className="space-y-4">
                            <FormField control={form.control} name="id" render={({ field }) => (
                                <FormItem><FormLabel>ID del Rol (único)</FormLabel><FormControl><Input {...field} placeholder="ej: auditor_externo" /></FormControl><FormMessage /></FormItem>
                            )}/>
                             <FormField control={form.control} name="name" render={({ field }) => (
                                <FormItem><FormLabel>Nombre del Rol</FormLabel><FormControl><Input {...field} placeholder="Ej: Auditor Externo" /></FormControl><FormMessage /></FormItem>
                            )}/>
                            <FormField control={form.control} name="description" render={({ field }) => (
                                <FormItem><FormLabel>Descripción</FormLabel><FormControl><Textarea {...field} placeholder="Describe para qué se usará este rol." /></FormControl><FormMessage /></FormItem>
                            )}/>
                        </form>
                    </Form>
                    <div className="space-y-4">
                        <h4 className="font-semibold text-lg">Permisos para el Nuevo Rol</h4>
                        <PermissionsForm 
                            initialPermissions={selectedPermissions}
                            allPermissions={allPermissions}
                            onSubmit={setSelectedPermissions}
                            isSubmittingForParent={true}
                        />
                    </div>
                </div>
                 <DialogFooter className="p-6 border-t">
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                    <Button type="submit" form="new-role-form" disabled={isSaving}>
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>} Guardar Rol
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}


// Component for managing survey questions
function RolesTab() {
    const [rolesData, setRolesData] = useState<RoleData[]>([]);
    const [permissionsData, setPermissionsData] = useState<Permission[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingRole, setEditingRole] = useState<RoleData | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isNewRoleDialogOpen, setIsNewRoleDialogOpen] = useState(false);
    const { toast } = useToast();

    const fetchRolesAndPermissions = async () => {
        setLoading(true);
        const data = await getRolesAndPermissions();
        setRolesData(data.roles);
        setPermissionsData(data.permissions);
        setLoading(false);
    };

    useEffect(() => {
        fetchRolesAndPermissions();
    }, []);

    const handleSavePermissions = async (updatedPermissions: string[]) => {
        if (!editingRole) return;
        setIsSaving(true);
        const result = await updateRolePermissions(editingRole.id, updatedPermissions);
        setIsSaving(false);

        if (result.success) {
            toast({ title: "Permisos Actualizados", description: `Se guardaron los nuevos permisos para el rol ${editingRole.name}.` });
            setEditingRole(null);
            await fetchRolesAndPermissions();
        } else {
            toast({ title: "Error", description: result.error || "No se pudieron guardar los cambios.", variant: "destructive" });
        }
    };


    if (loading) {
        return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
    }

    return (
        <>
            <div className="flex justify-end mb-4">
                <Button onClick={() => setIsNewRoleDialogOpen(true)} className="bg-[#2a2a2a] text-white hover:bg-gray-700">
                    <PlusCircle className="mr-2 h-4 w-4" /> Crear Nuevo Rol
                </Button>
            </div>
            <Accordion type="single" collapsible className="w-full">
                {rolesData.map(role => (
                    <AccordionItem value={role.id} key={role.id}>
                        <AccordionTrigger className="hover:bg-muted/50 px-4 rounded-md">
                            <div className="flex items-center gap-3">
                                <Shield className="h-5 w-5 text-primary" />
                                <div className="text-left">
                                    <p className="font-semibold">{role.name}</p>
                                    <p className="text-xs text-muted-foreground">{role.description}</p>
                                </div>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="p-4 bg-background border rounded-b-md">
                            <div className="flex justify-between items-start">
                                <h4 className="font-medium mb-2">Permisos Asignados:</h4>
                                <Button variant="outline" size="sm" onClick={() => setEditingRole(role)}>
                                    <Edit className="mr-2 h-3 w-3" /> Editar Permisos
                                </Button>
                            </div>
                            {role.permissions.includes("*") ? (
                                <div className="flex items-center gap-2 p-2 rounded-md bg-blue-50 border border-blue-200 text-blue-700 mt-2">
                                    <Shield className="h-4 w-4"/>
                                    <p className="text-sm">Este rol tiene <strong>acceso total</strong> a todas las funcionalidades del sistema.</p>
                                </div>
                            ) : (
                                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                                    {permissionsData.map(p => (
                                        <li key={p.id} className="flex items-start gap-2 p-2 rounded-md transition-colors hover:bg-muted/50">
                                            {role.permissions.includes(p.id) ? 
                                                <Check className="h-4 w-4 mt-0.5 text-green-600 flex-shrink-0" /> : 
                                                <div className="h-4 w-4 flex-shrink-0" />
                                            }
                                            <div>
                                                <p className="text-sm font-medium">{p.name}</p>
                                                <p className="text-xs text-muted-foreground">{p.description}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
            
            <Dialog open={!!editingRole} onOpenChange={(isOpen) => !isOpen && setEditingRole(null)}>
                <DialogContent className="max-w-4xl p-0">
                    <DialogHeader className="bg-primary text-primary-foreground p-4 rounded-t-lg">
                        <DialogTitle>Editar Permisos para "{editingRole?.name}"</DialogTitle>
                        <DialogDescription className="text-primary-foreground/80">{editingRole?.description}</DialogDescription>
                    </DialogHeader>
                    {editingRole && (
                       <div className="p-6">
                         <PermissionsForm
                            initialPermissions={editingRole.permissions}
                            allPermissions={permissionsData}
                            onSubmit={handleSavePermissions}
                            isLoading={isSaving}
                        />
                       </div>
                    )}
                </DialogContent>
            </Dialog>
            <NewRoleDialog 
                open={isNewRoleDialogOpen} 
                onOpenChange={setIsNewRoleDialogOpen}
                onRoleCreated={fetchRolesAndPermissions}
            />
        </>
    );
};

const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

const UsuariosTab = () => {
    const [users, setUsers] = useState<UserProfileData[]>([]);
    const [roles, setRoles] = useState<RoleData[]>([]);
    const [loading, setLoading] = useState(true);
    const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            const [userList, rolesData] = await Promise.all([
                getUsers(),
                getRolesAndPermissions().then(data => data.roles)
            ]);
            setUsers(userList);
            setRoles(rolesData);
            setLoading(false);
        }
        fetchData();
    }, []);

    const handleRoleChange = async (userId: string, newRole: string) => {
        setUpdatingUserId(userId);
        const result = await updateUserProfileByAdmin(userId, { role: newRole });
        if (result.success) {
            setUsers(prevUsers => prevUsers.map(u => u.id === userId ? { ...u, role: newRole } : u));
            toast({ title: "Rol Actualizado", description: "El rol del usuario ha sido actualizado." });
        } else {
            toast({ title: "Error", description: result.error || "No se pudo actualizar el rol.", variant: "destructive" });
        }
        setUpdatingUserId(null);
    };

    if (loading) {
        return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Asignación de Roles por Usuario</CardTitle>
                <CardDescription>Visualiza y modifica los roles asignados a cada usuario del sistema.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Usuario</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead className="w-[200px]">Rol Actual</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.map(user => (
                            <TableRow key={user.id}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={user.photoURL ?? undefined} alt={user.displayName || ''} />
                                            <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                                        </Avatar>
                                        <Link href={`/admin/users/${user.id}`} className="font-medium hover:underline">{user.displayName}</Link>
                                    </div>
                                </TableCell>
                                <TableCell className="text-muted-foreground">{user.email}</TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        <Select
                                            value={user.role}
                                            onValueChange={(newRole) => handleRoleChange(user.id!, newRole)}
                                            disabled={updatingUserId === user.id}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Seleccionar rol..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {roles.map(role => (
                                                    <SelectItem key={role.id} value={role.id} className="capitalize">{role.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {updatingUserId === user.id && <Loader2 className="h-4 w-4 animate-spin" />}
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

export default function PermisosPage() {
    return (
        <div className="space-y-6">
            <PageHeader
                title="Gestión de Permisos y Roles"
                description="Administra lo que cada usuario puede ver y hacer dentro del portal."
            />

            <Tabs defaultValue="roles" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="roles">
                        <Shield className="mr-2 h-4 w-4" />
                        Gestionar por Rol
                    </TabsTrigger>
                    <TabsTrigger value="usuarios">
                        <Users className="mr-2 h-4 w-4" />
                        Gestionar por Usuario
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="roles" className="mt-4">
                    <RolesTab />
                </TabsContent>
                <TabsContent value="usuarios" className="mt-4">
                    <UsuariosTab />
                </TabsContent>
            </Tabs>
        </div>
    );
}
