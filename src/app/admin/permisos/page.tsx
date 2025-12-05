"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { Checkbox } from '@/components/ui/checkbox';
import { getRolesAndPermissions, getUsers, updateUserProfileByAdmin, updateRolePermissions, saveRole, updateRoleDetails } from '@/lib/actions';
import type { RoleData, Permission, UserProfileData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, PlusCircle, ChevronDown, ChevronRight, Edit } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogClose, DialogFooter } from '@/components/ui/dialog';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { PermissionsForm } from '@/components/permissions-form';

const permissionHierarchy = [
    {
        name: "Gestión de Operaciones",
        permissions: [],
        subGroups: [
            {
                name: "Actas y Remisiones",
                permissions: ["view:actas:historial", "view:actas:consultar", "create:acta", "create:acta_entrega_retiro", "view:actas_entrega_retiro:historial", "create:informe_tecnico", "view:informes_tecnicos:historial", "create:remision", "view:remisiones:historial", "manage:remisiones"],
            },
            {
                name: "Viáticos",
                permissions: ["create:viatico", "manage:viaticos", "view:viaticos:historial", "manage:viaticos_table"],
            },
            {
                name: "Préstamo de Equipos",
                permissions: ["create:prestamo_solicitud", "view:prestamos:calendario", "view:prestamos:historial", "manage:prestamos_entrega"],
            },
            {
                name: "Inventario TI",
                permissions: ["view:inventory", "view:inventory:schedule"]
            }
        ]
    },
    {
        name: "Inventario y Ventas",
        permissions: [],
        subGroups: [
            {
                name: "e-lab Tienda",
                permissions: ["view:elab", "manage:products", "view:orders", "manage:reports"]
            },
            {
                name: "Gestión de Inventario",
                permissions: ["manage:stock_in", "manage:stock_out", "view:stock", "view:inventory_reports"]
            }
        ]
    },
    {
        name: "Capacitación y Conocimiento",
        permissions: ["view:course", "view:tutorials", "view:knowledge_base", "view:documentation", "view:presentations"],
    },
    {
        name: "Administración",
        permissions: ["view:surveys:results", "manage:surveys", "manage:users", "manage:personnel", "manage:process_leader", "manage:permissions"],
    },
     {
        name: "Utilidades",
        permissions: ["view:telepresencia", "view:directorio_interno", "use:generador_nomenclatura", "view:nomenclatura"]
    }
];

function PermissionRow({ 
    permission, 
    roles, 
    handlePermissionChange, 
    indent = 0 
}: { 
    permission: Permission; 
    roles: RoleData[];
    handlePermissionChange: (roleId: string, permissionId: string, checked: boolean) => void;
    indent?: number;
}) {
    return (
        <TableRow>
            <TableCell style={{ paddingLeft: `${1 + indent * 1.5}rem` }}>{permission.name}</TableCell>
            {roles.map(role => (
                <TableCell key={role.id} className="text-center">
                    <Checkbox
                        checked={role.permissions.includes(permission.id) || role.permissions.includes('*')}
                        disabled={role.permissions.includes('*')}
                        onCheckedChange={(checked) => handlePermissionChange(role.id, permission.id, !!checked)}
                    />
                </TableCell>
            ))}
        </TableRow>
    );
}

function GroupHeaderRow({
    title,
    roles,
    permissionsInGroup,
    handleGroupPermissionChange,
    indent = 0,
    isExpanded,
    onToggle
}: {
    title: string;
    roles: RoleData[];
    permissionsInGroup: string[];
    handleGroupPermissionChange: (roleId: string, permissions: string[], checked: boolean) => void;
    indent?: number;
    isExpanded: boolean;
    onToggle: () => void;
}) {
    return (
        <TableRow className="bg-muted/50 hover:bg-muted/80">
            <TableCell style={{ paddingLeft: `${1 + indent * 1.5}rem` }} className="font-semibold">
                <button onClick={onToggle} className="flex items-center gap-2">
                    {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    {title}
                </button>
            </TableCell>
            {roles.map(role => {
                const allSelected = permissionsInGroup.every(p => role.permissions.includes(p) || role.permissions.includes('*'));
                const isIndeterminate = !allSelected && permissionsInGroup.some(p => role.permissions.includes(p));

                return (
                    <TableCell key={role.id} className="text-center">
                        <Checkbox
                            checked={allSelected}
                            onCheckedChange={(checked) => handleGroupPermissionChange(role.id, permissionsInGroup, !!checked)}
                            disabled={role.permissions.includes('*')}
                            aria-label={`Select all for ${title} in ${role.name}`}
                        />
                    </TableCell>
                );
            })}
        </TableRow>
    );
}

export default function PermisosPage() {
    const [roles, setRoles] = useState<RoleData[]>([]);
    const [permissions, setPermissions] = useState<Permission[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(["Gestión de Operaciones", "Actas y Remisiones"]));

    const fetchRolesAndPermissions = async () => {
        setLoading(true);
        const data = await getRolesAndPermissions();
        // Sort roles as per the image
        const roleOrder = ['admin', 'lider_proceso', 'financiero', 'tienda_admin', 'coordinador_soporte', 'tecnico', 'usuario', 'telecom_admin', 'insumos_admin'];
        const sortedRoles = data.roles.sort((a, b) => {
            const indexA = roleOrder.indexOf(a.id);
            const indexB = roleOrder.indexOf(b.id);
            if (indexA === -1) return 1;
            if (indexB === -1) return -1;
            return indexA - indexB;
        });
        setRoles(sortedRoles);
        setPermissions(data.permissions);
        setLoading(false);
    };

    useEffect(() => {
        fetchRolesAndPermissions();
    }, []);

    const handlePermissionChange = async (roleId: string, permissionId: string, checked: boolean) => {
        const role = roles.find(r => r.id === roleId);
        if (!role) return;

        let newPermissions;
        if (checked) {
            newPermissions = [...role.permissions, permissionId];
        } else {
            newPermissions = role.permissions.filter(p => p !== permissionId);
        }

        const result = await updateRolePermissions(roleId, newPermissions);
        if (result.success) {
            toast({ title: "Permiso actualizado", description: `Permiso para '${permissionId}' ${checked ? 'añadido' : 'eliminado'} del rol '${role.name}'.`, duration: 2000 });
            await fetchRolesAndPermissions(); // Re-fetch to confirm state
        } else {
            toast({ title: "Error", description: "No se pudo actualizar el permiso.", variant: "destructive" });
        }
    };
    
    const handleGroupPermissionChange = async (roleId: string, permissionsToToggle: string[], checked: boolean) => {
        const role = roles.find(r => r.id === roleId);
        if (!role) return;

        let currentPermissions = new Set(role.permissions);
        if (checked) {
            permissionsToToggle.forEach(p => currentPermissions.add(p));
        } else {
            permissionsToToggle.forEach(p => currentPermissions.delete(p));
        }

        const result = await updateRolePermissions(roleId, Array.from(currentPermissions));
        if (result.success) {
            toast({ title: "Permisos de Grupo Actualizados", description: `Permisos actualizados para el rol '${role.name}'.`, duration: 2000 });
            await fetchRolesAndPermissions();
        } else {
            toast({ title: "Error", description: "No se pudieron actualizar los permisos del grupo.", variant: "destructive" });
        }
    };
    
    const toggleGroup = (groupName: string) => {
        setExpandedGroups(prev => {
            const newSet = new Set(prev);
            if (newSet.has(groupName)) {
                newSet.delete(groupName);
            } else {
                newSet.add(groupName);
            }
            return newSet;
        });
    };

    const permissionsById = useMemo(() => new Map(permissions.map(p => [p.id, p])), [permissions]);

    const renderGroup = (group: any, indent: number = 0) => {
        const allSubPermissions = [...group.permissions, ...(group.subGroups || []).flatMap((sg: any) => sg.permissions)];
        const isExpanded = expandedGroups.has(group.name);

        return (
            <React.Fragment key={group.name}>
                <GroupHeaderRow 
                    title={group.name} 
                    roles={roles} 
                    permissionsInGroup={allSubPermissions} 
                    handleGroupPermissionChange={handleGroupPermissionChange}
                    indent={indent}
                    isExpanded={isExpanded}
                    onToggle={() => toggleGroup(group.name)}
                />
                {isExpanded && group.subGroups?.map((subGroup: any) => renderGroup(subGroup, indent + 1))}
                {isExpanded && group.permissions.map((permissionId: string) => {
                    const permission = permissionsById.get(permissionId);
                    return permission ? <PermissionRow key={permissionId} permission={permission} roles={roles} handlePermissionChange={handlePermissionChange} indent={indent + 1} /> : null;
                })}
            </React.Fragment>
        );
    };
    
    return (
        <div className="space-y-6">
            <PageHeader
                title="Gestión de Roles y Permisos"
                description="Visualiza y edita qué roles tienen acceso a cada módulo del portal."
            />
            
            <Card>
                <CardHeader>
                    <CardTitle>Matriz de Permisos</CardTitle>
                    <CardDescription>Gestiona el acceso por roles. Los cambios se guardan automáticamente.</CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                    {loading ? (
                         <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="min-w-[250px]">Módulo / Aplicación</TableHead>
                                    {roles.map(role => (
                                        <TableHead key={role.id} className="text-center">{role.name}</TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {permissionHierarchy.map(group => renderGroup(group))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
