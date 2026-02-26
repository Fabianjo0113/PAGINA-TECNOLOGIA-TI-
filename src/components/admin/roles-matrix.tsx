
"use client";

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { getRolesAndPermissions, updateRolePermissions, saveRole, updateRoleDetails } from '@/lib/actions/users';
import type { RoleData, Permission } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, PlusCircle, ChevronDown, ChevronRight, Settings, Edit, Save, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { navConfig } from '@/lib/nav-config';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from "@/lib/utils";

const roleFormSchema = z.object({
  id: z.string().min(1, "El ID es requerido.").regex(/^[a-zA-Z0-9_]+$/, "Solo letras, números y guiones bajos."),
  name: z.string().min(1, "El nombre es requerido."),
  description: z.string().optional(),
});

type RoleFormValues = z.infer<typeof roleFormSchema>;

export function RolesMatrix() {
    const [roles, setRoles] = useState<RoleData[]>([]);
    const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
    const [loading, setLoading] = useState(true);
    const [isEditMode, setIsEditMode] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();
    
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
    const [isRoleFormOpen, setIsRoleFormOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<RoleData | null>(null);

    const form = useForm<RoleFormValues>({
        resolver: zodResolver(roleFormSchema),
        defaultValues: { id: '', name: '', description: '' },
    });
    
    const watchedName = form.watch('name');

    useEffect(() => {
        if (!isRoleFormOpen) {
            form.reset({ id: '', name: '', description: '' });
        } else if (editingRole) {
            form.reset({ id: editingRole.id, name: editingRole.name, description: editingRole.description });
        }
    }, [isRoleFormOpen, editingRole, form]);
    
    useEffect(() => {
      if (isRoleFormOpen && !editingRole && watchedName) {
        const autoDesc = `Acceso para el rol de ${watchedName}.`;
        if (form.getValues('description') !== autoDesc) {
            form.setValue('description', autoDesc);
        }
      }
    }, [watchedName, editingRole, isRoleFormOpen, form]);

    const fetchRolesAndPermissions = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getRolesAndPermissions();
            const roleOrder = ['admin', 'lider_proceso', 'financiero', 'tecnico', 'usuario'];
            const sortedRoles = data.roles.sort((a, b) => {
                const indexA = roleOrder.indexOf(a.id);
                const indexB = roleOrder.indexOf(b.id);
                if(indexA === -1 && indexB === -1) return a.name.localeCompare(b.name);
                if(indexA === -1) return 1;
                if(indexB === -1) return -1;
                return indexA - indexB;
            });
            setRoles(sortedRoles);
            setAllPermissions(data.permissions);
            
            const initialExpanded = new Set<string>();
            const expandAll = (items: any[], prefix = '') => {
                items.forEach(item => {
                    if (item.subItems) {
                        const groupId = `${prefix}${item.label}`;
                        initialExpanded.add(groupId);
                        expandAll(item.subItems, `${groupId}-`);
                    }
                });
            };
            expandAll(navConfig);
            setExpandedGroups(initialExpanded);
        } catch (error) {
            console.error("Error fetching data:", error);
            toast({ title: "Error", description: "No se pudieron cargar los roles y permisos.", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        fetchRolesAndPermissions();
    }, [fetchRolesAndPermissions]);
    
    const toggleGroup = (groupId: string) => {
        setExpandedGroups(prev => {
            const newSet = new Set(prev);
            if (newSet.has(groupId)) newSet.delete(groupId);
            else newSet.add(groupId);
            return newSet;
        });
    };

    const handlePermissionChange = (roleId: string, permissionId: string, checked: boolean) => {
        setRoles(currentRoles => 
            currentRoles.map(role => {
                if (role.id === roleId) {
                    const currentPermissions = new Set(role.permissions);
                    if (checked) {
                        currentPermissions.add(permissionId);
                    } else {
                        currentPermissions.delete(permissionId);
                    }
                    return { ...role, permissions: Array.from(currentPermissions) };
                }
                return role;
            })
        );
    };

    const handleSaveChanges = async () => {
        setIsSaving(true);
        try {
            const promises = roles.map(role => 
                updateRolePermissions(role.id, role.permissions)
            );
            await Promise.all(promises);
            toast({ title: "¡Éxito!", description: "Todos los permisos se han guardado correctamente." });
            setIsEditMode(false);
            await fetchRolesAndPermissions(); // Re-fetch to confirm server state
        } catch (e) {
             toast({ title: "Error", description: "Ocurrió un error inesperado al guardar.", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };

    const handleCancelEdit = () => {
        fetchRolesAndPermissions(); // Re-fetch to discard local changes
        setIsEditMode(false);
    };

    const handleRoleFormSubmit = async (data: RoleFormValues) => {
        const result = editingRole
            ? await updateRoleDetails(editingRole.id, data)
            : await saveRole({ ...data, permissions: [] });

        if (result.success) {
            toast({ title: `Rol ${editingRole ? 'actualizado' : 'creado'}`, description: `El rol "${data.name}" ha sido guardado.` });
            setIsRoleFormOpen(false);
            setEditingRole(null);
            await fetchRolesAndPermissions();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo guardar el rol.", variant: "destructive" });
        }
    };
    
    const openRoleDialog = (role: RoleData | null) => {
        setEditingRole(role);
        setIsRoleFormOpen(true);
    };

    const renderRows = (items: any[], level = 0, prefix = '') => {
        return items.flatMap(item => {
            const isGroup = item.subItems && item.subItems.length > 0;
            const groupId = `${prefix}${item.label}`;
            const isExpanded = expandedGroups.has(groupId);
            
            const row = (
                <TableRow key={groupId}>
                    <TableCell style={{ paddingLeft: `${1 + level * 1.5}rem` }} className="font-medium">
                        <div className="flex items-center gap-1">
                            {isGroup ? (
                                <button onClick={() => toggleGroup(groupId)} className="p-1 -ml-1">
                                    {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                </button>
                            ) : (
                                <div className="w-6"></div> // Placeholder for alignment
                            )}
                            <span className="text-sm">{item.label}</span>
                        </div>
                    </TableCell>
                    {roles.map(role => (
                        <TableCell key={role.id} className="text-center">
                            {item.permissions ? (
                                <Checkbox
                                    checked={role.permissions.includes('*') || role.permissions.includes(item.permissions)}
                                    onCheckedChange={(checked) => handlePermissionChange(role.id, item.permissions, !!checked)}
                                    disabled={!isEditMode || role.permissions.includes('*')}
                                />
                            ) : null}
                        </TableCell>
                    ))}
                </TableRow>
            );

            const childrenRows = isGroup && isExpanded ? renderRows(item.subItems, level + 1, `${groupId}-`) : [];

            return [row, ...childrenRows];
        });
    };


    return (
        <Card>
            <CardHeader className="relative">
                <div>
                  <CardTitle>Matriz de Permisos</CardTitle>
                  <CardDescription>Gestiona el acceso por roles a los módulos de la aplicación.</CardDescription>
                </div>
                <div className="absolute top-4 right-4 flex items-center gap-2">
                    {isEditMode ? (
                        <>
                             <Button variant="outline" onClick={handleCancelEdit} disabled={isSaving}>
                                <X className="mr-2 h-4 w-4" /> Cancelar
                            </Button>
                            <Button onClick={handleSaveChanges} disabled={isSaving}>
                                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4"/>}
                                Guardar Cambios
                            </Button>
                        </>
                    ) : (
                        <>
                            <Dialog open={isRoleFormOpen} onOpenChange={setIsRoleFormOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" onClick={() => openRoleDialog(null)}><PlusCircle className="mr-2 h-4 w-4"/>Crear Rol</Button>
                                </DialogTrigger>
                                 <DialogContent className="p-0">
                                    <DialogHeader className="p-6 bg-primary text-primary-foreground rounded-t-lg">
                                      <DialogTitle>{editingRole ? 'Editar Rol' : 'Crear Nuevo Rol'}</DialogTitle>
                                       <DialogDescription className="text-primary-foreground/80">{editingRole ? 'Modifica los detalles del rol.' : 'Crea un nuevo rol y luego asígnale permisos en la matriz.'}</DialogDescription>
                                    </DialogHeader>
                                    <div className="p-6">
                                        <Form {...form}>
                                          <form onSubmit={form.handleSubmit(handleRoleFormSubmit)} className="space-y-4">
                                            <FormField control={form.control} name="name" render={({ field }) => (
                                              <FormItem><FormLabel>Nombre del Rol</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                            )} />
                                            <FormField control={form.control} name="id" render={({ field }) => (
                                              <FormItem><FormLabel>ID del Rol</FormLabel><FormControl><Input {...field} disabled={!!editingRole} /></FormControl><FormMessage /></FormItem>
                                            )} />
                                            <FormField control={form.control} name="description" render={({ field }) => (
                                              <FormItem><FormLabel>Descripción</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                                            )} />
                                            <DialogFooter>
                                              <Button type="button" variant="ghost" onClick={() => setIsRoleFormOpen(false)}>Cancelar</Button>
                                              <Button type="submit" disabled={form.formState.isSubmitting}>
                                                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                                                Guardar
                                              </Button>
                                            </DialogFooter>
                                          </form>
                                        </Form>
                                    </div>
                                  </DialogContent>
                            </Dialog>
                            <Button onClick={() => setIsEditMode(true)}>
                                <Edit className="mr-2 h-4 w-4" /> Editar Matriz
                            </Button>
                        </>
                    )}
                </div>
            </CardHeader>
            <CardContent className="p-0">
                <div className="table-responsive">
                    {loading ? (
                        <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[350px]">Módulo / Permiso</TableHead>
                                    {roles.map(role => (
                                        <TableHead key={role.id} className="text-center capitalize">
                                            <div className="flex items-center justify-center gap-2">
                                                {role.name.replace(/_/g, ' ')}
                                                {isEditMode && (
                                                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openRoleDialog(role)}>
                                                      <Settings className="h-4 w-4" />
                                                  </Button>
                                                )}
                                            </div>
                                        </TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                               {renderRows(navConfig)}
                            </TableBody>
                        </Table>
                    )}
                </div>
            </CardContent>
             <CardFooter>
                <p className="text-xs text-muted-foreground pt-4">
                    La matriz de permisos se basa en la estructura de navegación.
                </p>
            </CardFooter>
        </Card>
    );
}
