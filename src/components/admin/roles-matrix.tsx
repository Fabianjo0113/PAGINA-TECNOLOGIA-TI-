
"use client";

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { getRolesAndPermissions, updateRolePermissions, saveRole, updateRoleDetails } from '@/lib/actions';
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
    const [editedRoles, setEditedRoles] = useState<RoleData[]>([]);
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
        }
    }, [isRoleFormOpen, form]);
    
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
            setEditedRoles(JSON.parse(JSON.stringify(sortedRoles))); // Deep copy for editing
            setAllPermissions(data.permissions);
            
            // Expand all groups by default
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
    
    const handlePermissionChange = (roleId: string, permissionIds: string[], checked: boolean) => {
        setEditedRoles(currentRoles => 
            currentRoles.map(role => {
                if (role.id === roleId) {
                    const currentPermissions = new Set(role.permissions);
                    if (checked) {
                        permissionIds.forEach(pId => currentPermissions.add(pId));
                    } else {
                        permissionIds.forEach(pId => currentPermissions.delete(pId));
                    }
                    return { ...role, permissions: Array.from(currentPermissions) };
                }
                return role;
            })
        );
    };


    const handleSaveChanges = async () => {
        setIsSaving(true);
        const promises = editedRoles.map(role => 
            updateRolePermissions(role.id, role.permissions)
        );
        const results = await Promise.all(promises);

        const failed = results.filter(r => !r.success);
        if (failed.length > 0) {
            toast({ title: "Error", description: "Algunos permisos no se pudieron guardar. Por favor, intente de nuevo.", variant: "destructive" });
        } else {
            toast({ title: "¡Éxito!", description: "Todos los permisos se han guardado correctamente." });
        }
        
        await fetchRolesAndPermissions(); // Re-fetch to confirm state
        setIsSaving(false);
        setIsEditMode(false);
    };

    const handleCancelEdit = () => {
        setEditedRoles(JSON.parse(JSON.stringify(roles))); // Revert to original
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
        form.reset(role ? { id: role.id, name: role.name, description: role.description } : { id: '', name: '', description: '' });
        setIsRoleFormOpen(true);
    };

    const allPermissionsById = useMemo(() => new Map(allPermissions.map(p => [p.id, p])), [allPermissions]);
    
    const getAllSubPermissions = useCallback((items: any[]): string[] => {
        let permissions: string[] = [];
        for (const item of items) {
            if (item.permissions && allPermissionsById.has(item.permissions)) {
                 permissions.push(item.permissions);
            }
            if (item.subItems) {
                permissions = [...permissions, ...getAllSubPermissions(item.subItems)];
            }
        }
        return permissions;
    }, [allPermissionsById]);

     const renderRows = useCallback((items: any[], level = 0): React.ReactNode[] => {
        const currentRoles = isEditMode ? editedRoles : roles;

        return items.flatMap(item => {
            const indentClass = `pl-${4 + level * 4}`;
            const isGroup = !!item.subItems && item.subItems.length > 0;
            const groupId = `${item.label}-${level}`;
            const isExpanded = expandedGroups.has(groupId);
            
            const allSubPermissions = isGroup ? getAllSubPermissions(item.subItems) : (item.permissions && allPermissionsById.has(item.permissions) ? [item.permissions] : []);
            
            const groupRow = (
                <TableRow key={groupId} className="hover:bg-muted/30 text-sm">
                    <TableCell className={`${indentClass} font-medium`}>
                        <div className="flex items-center gap-2">
                             {isGroup ? (
                                <button onClick={() => toggleGroup(groupId)} className="p-1 -ml-1">
                                    {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                </button>
                            ) : (
                              <span className="inline-block w-6"></span>
                            )}
                            <span>{item.label}</span>
                        </div>
                    </TableCell>
                     {currentRoles.map(role => {
                        const isDisabled = role.id === 'admin' || !isEditMode;
                        const hasAll = allSubPermissions.length > 0 && allSubPermissions.every(id => role.permissions.includes(id));
                        const hasSome = allSubPermissions.length > 0 && allSubPermissions.some(id => role.permissions.includes(id));
                        const isIndeterminate = hasSome && !hasAll;
                        
                        return (
                            <TableCell key={role.id} className="text-center">
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <div>
                                                <Checkbox
                                                    checked={role.id === 'admin' || hasAll}
                                                    onCheckedChange={(checked) => handlePermissionChange(role.id, allSubPermissions, !!checked)}
                                                    data-state={isIndeterminate && !isDisabled ? 'indeterminate' : (role.id === 'admin' || hasAll) ? 'checked' : 'unchecked'}
                                                    disabled={isDisabled || allSubPermissions.length === 0}
                                                    aria-label={`Permiso para ${item.label} en rol ${role.name}`}
                                                />
                                            </div>
                                        </TooltipTrigger>
                                        {role.id === 'admin' && <TooltipContent><p>Acceso total</p></TooltipContent>}
                                    </Tooltip>
                                </TooltipProvider>
                            </TableCell>
                        );
                    })}
                </TableRow>
            );

            let childrenRows: React.ReactNode[] = [];
            if (isGroup && isExpanded) {
                childrenRows = renderRows(item.subItems, level + 1);
            }

            return [groupRow, ...childrenRows];
        });
    }, [isEditMode, roles, editedRoles, expandedGroups, toggleGroup, handlePermissionChange, getAllSubPermissions, allPermissionsById]);


    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Matriz de Permisos</CardTitle>
                  <CardDescription>Gestiona el acceso por roles a los módulos de la aplicación.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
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
                            <Button variant="outline" onClick={() => openRoleDialog(null)}><PlusCircle className="mr-2 h-4 w-4"/>Crear Rol</Button>
                            <Button onClick={() => setIsEditMode(true)}>
                                <Edit className="mr-2 h-4 w-4" /> Editar Matriz
                            </Button>
                        </>
                    )}
                </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
                {loading ? (
                    <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                ) : (
                    <Table className="min-w-[1200px]">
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
            </CardContent>
             <CardFooter>
                <p className="text-xs text-muted-foreground pt-4">
                    La matriz de permisos se basa en la estructura de navegación. El rol 'Administrador' siempre tiene acceso completo.
                </p>
            </CardFooter>

             <Dialog open={isRoleFormOpen} onOpenChange={setIsRoleFormOpen}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingRole ? 'Editar Rol' : 'Crear Nuevo Rol'}</DialogTitle>
                </DialogHeader>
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
              </DialogContent>
            </Dialog>
        </Card>
    );
}
