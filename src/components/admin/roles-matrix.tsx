
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { getRolesAndPermissions, updateRolePermissions, saveRole, updateRoleDetails } from '@/lib/actions';
import type { RoleData, Permission } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, PlusCircle, ChevronDown, ChevronRight, Settings } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const permissionHierarchy = [
    {
        name: "Gestión de Operaciones",
        id: 'view:gestion',
        subGroups: [
            { name: "Actas de Mantenimiento", id: 'view:actas', permissions: ["view:actas:historial", "create:acta", "view:actas:consultar"] },
            { name: "Actas de Entrega/Retiro", id: 'view:actas_entrega_retiro', permissions: ["create:acta_entrega_retiro", "view:actas_entrega_retiro:historial"] },
            { name: "Informes Técnicos", id: 'view:informes_tecnicos', permissions: ["create:informe_tecnico", "view:informes_tecnicos:historial"] },
            { name: "Remisiones", id: 'view:remisiones', permissions: ["create:remision", "view:remisiones:historial", "manage:remisiones"] },
            { name: "Viáticos", id: 'view:viaticos', permissions: ["create:viatico", "manage:viaticos", "view:viaticos:historial", "manage:viaticos_table"] },
            { name: "Préstamo de Equipos", id: 'view:prestamos', permissions: ["create:prestamo_solicitud", "view:prestamos:calendario", "view:prestamos:historial", "manage:prestamos_entrega"] },
        ]
    },
    {
        name: "Activos y Adquisiciones",
        id: 'view:activos',
        subGroups: [
            { name: "Inventario TI", id: 'view:inventario_ti', permissions: ["view:inventory", "view:inventory:schedule"] },
            { name: "Tienda e-lab", id: 'view:tienda_elab', permissions: ["view:elab", "manage:products", "view:orders", "manage:reports"] },
            { name: "Gestión de Stock", id: 'view:gestion_stock', permissions: ["manage:stock_in", "manage:stock_out", "manage:stock_transfer", "manage:stock_return", "manage:stock_salvage", "view:inventory_reports"] }
        ]
    },
    {
        name: "Capacitación y Conocimiento",
        id: 'view:capacitacion',
        permissions: ["view:course", "view:tutorials", "view:knowledge_base", "view:documentation", "view:presentations"]
    },
    {
        name: "Administración",
        id: 'view:admin',
        subGroups: [
            { name: "Encuestas", id: 'view:encuestas_module', permissions: ["view:surveys", "view:surveys:results", "manage:surveys"] },
            { name: "Gestión de Personal", id: 'view:personal_module', permissions: ["manage:users", "manage:personnel", "manage:process_leader", "manage:permissions"] },
            { name: "Utilidades", id: 'view:utilidades_module', permissions: ["view:telepresencia", "view:directorio_interno", "use:generador_nomenclatura", "view:nomenclatura", "manage:sedes"] }
        ]
    },
    {
        name: "General",
        id: 'view:general',
        permissions: ["view:dashboard", "view:profile"]
    }
];

const roleFormSchema = z.object({
  id: z.string().min(3, "El ID debe tener al menos 3 caracteres.").regex(/^[a-z_]+$/, "Solo letras minúsculas y guiones bajos."),
  name: z.string().min(3, "El nombre es requerido."),
  description: z.string().min(1, "La descripción es requerida."),
});

type RoleFormValues = z.infer<typeof roleFormSchema>;

export function RolesMatrix() {
    const [roles, setRoles] = useState<RoleData[]>([]);
    const [permissions, setPermissions] = useState<Permission[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();
    
    const [isRoleFormOpen, setIsRoleFormOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<RoleData | null>(null);
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
    const [expandedSubGroups, setExpandedSubGroups] = useState<Set<string>>(new Set());

    const form = useForm<RoleFormValues>();

    const fetchRolesAndPermissions = async () => {
        setLoading(true);
        const data = await getRolesAndPermissions();
        const roleOrder = ['admin', 'lider_proceso', 'financiero', 'tienda_admin', 'coordinador_soporte', 'tecnico', 'usuario', 'telecom_admin', 'insumos_admin'];
        const sortedRoles = data.roles.sort((a, b) => {
            const indexA = roleOrder.indexOf(a.id);
            const indexB = roleOrder.indexOf(b.id);
            return (indexA === -1 ? Infinity : indexA) - (indexB === -1 ? Infinity : indexB);
        });
        setRoles(sortedRoles);
        setPermissions(data.permissions);
        setLoading(false);
    };

    useEffect(() => {
        fetchRolesAndPermissions();
    }, []);

    const toggleGroup = (groupName: string) => {
        setExpandedGroups(prev => {
            const newSet = new Set(prev);
            if (newSet.has(groupName)) newSet.delete(groupName);
            else newSet.add(groupName);
            return newSet;
        });
    };
    
    const toggleSubGroup = (subGroupName: string) => {
        setExpandedSubGroups(prev => {
            const newSet = new Set(prev);
            if (newSet.has(subGroupName)) newSet.delete(subGroupName);
            else newSet.add(subGroupName);
            return newSet;
        });
    };
    
    const handlePermissionChange = async (roleId: string, permissionIds: string[], checked: boolean) => {
        const role = roles.find(r => r.id === roleId);
        if (!role) return;

        let newPermissions = new Set(role.permissions);
        if (checked) {
            permissionIds.forEach(p => newPermissions.add(p));
        } else {
            permissionIds.forEach(p => newPermissions.delete(p));
        }
        
        const result = await updateRolePermissions(roleId, Array.from(newPermissions));
        if (result.success) {
            toast({ title: "Permisos actualizados", duration: 2000 });
            await fetchRolesAndPermissions();
        } else {
            toast({ title: "Error", description: "No se pudieron actualizar los permisos.", variant: "destructive" });
        }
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
        form.reset(role || { id: '', name: '', description: '' });
        setIsRoleFormOpen(true);
    };

    const permissionsById = useMemo(() => new Map(permissions.map(p => [p.id, p])), [permissions]);
    
    const renderPermissionRows = (permissionIds: string[], indentClass: string) => {
        return permissionIds.map(permissionId => {
            const permission = permissionsById.get(permissionId);
            if (!permission) return null;
            return (
                <TableRow key={permissionId} className="hover:bg-muted/30 text-xs">
                    <TableCell className={indentClass}>{permission.name}</TableCell>
                    {roles.map(role => (
                        <TableCell key={role.id} className="text-center">
                            <Checkbox
                                checked={role.permissions.includes('*') || role.permissions.includes(permissionId)}
                                onCheckedChange={(checked) => handlePermissionChange(role.id, [permissionId], !!checked)}
                                disabled={role.permissions.includes('*')}
                            />
                        </TableCell>
                    ))}
                </TableRow>
            );
        });
    };
    
    const renderGroupRow = (name: string, allPermissionIds: string[], indentClass: string, isExpandable: boolean, onToggle: () => void, isExpanded: boolean) => {
        return (
            <TableRow key={name} className="bg-muted/50 font-semibold hover:bg-muted/80">
                <TableCell className={indentClass}>
                    <button onClick={onToggle} className="flex items-center gap-1 w-full text-left">
                        {isExpandable && (isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />)}
                        {name}
                    </button>
                </TableCell>
                {roles.map(role => {
                    const hasAll = allPermissionIds.every(id => role.permissions.includes('*') || role.permissions.includes(id));
                    const hasSome = allPermissionIds.some(id => role.permissions.includes('*') || role.permissions.includes(id));
                    const isIndeterminate = hasSome && !hasAll;
                    return (
                        <TableCell key={role.id} className="text-center">
                            <Checkbox
                                checked={hasAll}
                                onCheckedChange={(checked) => handlePermissionChange(role.id, allPermissionIds, !!checked)}
                                aria-label={`Permisos para ${name} en rol ${role.name}`}
                                data-state={isIndeterminate ? 'indeterminate' : (hasAll ? 'checked' : 'unchecked')}
                                disabled={role.permissions.includes('*')}
                            />
                        </TableCell>
                    );
                })}
            </TableRow>
        );
    };


    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Matriz de Permisos</CardTitle>
                  <CardDescription>Gestiona el acceso por roles a los módulos de la aplicación.</CardDescription>
                </div>
                <Button onClick={() => openRoleDialog(null)}><PlusCircle className="mr-2 h-4 w-4"/>Crear Rol</Button>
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
                                    <TableHead key={role.id} className="text-center">
                                        <div className="flex items-center justify-center gap-2">
                                        {role.name}
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openRoleDialog(role)}>
                                            <Settings className="h-4 w-4" />
                                        </Button>
                                        </div>
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {permissionHierarchy.map((group) => (
                                <React.Fragment key={group.name}>
                                    {renderGroupRow(group.name, group.subGroups?.flatMap(sg => sg.permissions) || group.permissions || [], 'pl-4 text-sm', true, () => toggleGroup(group.name), expandedGroups.has(group.name))}
                                    
                                    {expandedGroups.has(group.name) && group.subGroups?.map(subGroup => (
                                        <React.Fragment key={subGroup.name}>
                                            {renderGroupRow(subGroup.name, subGroup.permissions, 'pl-10 text-xs font-medium', true, () => toggleSubGroup(subGroup.name), expandedSubGroups.has(subGroup.name))}
                                            {expandedSubGroups.has(subGroup.name) && renderPermissionRows(subGroup.permissions, 'pl-16')}
                                        </React.Fragment>
                                    ))}
                                    
                                    {!group.subGroups && group.permissions && expandedGroups.has(group.name) && renderPermissionRows(group.permissions, 'pl-10')}
                                </React.Fragment>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>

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
