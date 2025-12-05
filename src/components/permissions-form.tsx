
"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Loader2, Save } from 'lucide-react';
import type { Permission } from '@/lib/schema';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { ShieldAlert } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ScrollArea } from './ui/scroll-area';


interface PermissionsFormProps {
  initialPermissions: string[];
  allPermissions: Permission[];
  onSubmit: (updatedPermissions: string[]) => Promise<void> | void;
  isLoading?: boolean;
  isSubmittingForParent?: boolean; // New prop
}

const permissionGroups: Record<string, string[]> = {
    "General": ["view:dashboard", "view:profile"],
    "Gestión de Actas": ["view:actas:historial", "view:actas:consultar", "create:acta", "create:acta_entrega_retiro", "view:actas_entrega_retiro:historial", "create:informe_tecnico", "view:informes_tecnicos:historial"],
    "Gestión de Remisiones": ["create:remision", "view:remisiones:historial", "manage:remisiones"],
    "Gestión de Viáticos": ["create:viatico", "manage:viaticos", "view:viaticos:historial", "manage:viaticos_table"],
    "Gestión de Préstamos": ["create:prestamo_solicitud", "view:prestamos:calendario", "view:prestamos:historial", "manage:prestamos_entrega"],
    "Inventario TI": ["view:inventory", "view:inventory:schedule"],
    "Tienda e-lab": ["view:elab", "manage:products", "view:orders", "manage:reports", "manage:stock_in", "manage:stock_out", "view:stock", "view:inventory_reports"],
    "Capacitación y Conocimiento": ["view:course", "view:tutorials", "view:knowledge_base", "view:documentation", "view:presentations"],
    "Administración del Portal": ["view:surveys:results", "manage:surveys", "manage:users", "manage:personnel", "manage:process_leader", "manage:permissions"],
    "Utilidades": ["view:telepresencia", "view:directorio_interno", "use:generador_nomenclatura", "view:nomenclatura"]
};

const findGroupForPermission = (permissionId: string) => {
    for (const group in permissionGroups) {
        if (permissionGroups[group].includes(permissionId)) {
            return group;
        }
    }
    return "Otros";
};


export function PermissionsForm({ initialPermissions, allPermissions, onSubmit, isLoading = false, isSubmittingForParent = false }: PermissionsFormProps) {
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set(initialPermissions));
  const isSuperAdmin = initialPermissions.includes('*');

  useEffect(() => {
    setSelectedPermissions(new Set(initialPermissions));
  }, [initialPermissions]);

  const handlePermissionChange = (permissionId: string, checked: boolean) => {
    const newSet = new Set(selectedPermissions);
    if (checked) {
      newSet.add(permissionId);
    } else {
      newSet.delete(permissionId);
    }
    setSelectedPermissions(newSet);
    if (isSubmittingForParent) {
      onSubmit(Array.from(newSet));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    let newSet: Set<string>;
    if (checked) {
      newSet = new Set(allPermissions.map(p => p.id));
    } else {
      newSet = new Set();
    }
    setSelectedPermissions(newSet);
    if (isSubmittingForParent) {
      onSubmit(Array.from(newSet));
    }
  };
  
  const handleSelectGroup = (groupPermissions: string[], checked: boolean) => {
    const newSet = new Set(selectedPermissions);
    if (checked) {
        groupPermissions.forEach(p => newSet.add(p));
    } else {
        groupPermissions.forEach(p => newSet.delete(p));
    }
    setSelectedPermissions(newSet);
    if (isSubmittingForParent) {
        onSubmit(Array.from(newSet));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSubmittingForParent) {
        onSubmit(Array.from(selectedPermissions));
    }
  };
  
  const groupedPermissions = React.useMemo(() => {
    const groups: Record<string, Permission[]> = {};
    Object.keys(permissionGroups).forEach(groupName => {
        groups[groupName] = [];
    });
    groups["Otros"] = [];

    allPermissions.forEach(p => {
        const groupName = findGroupForPermission(p.id);
        groups[groupName].push(p);
    });

    return Object.entries(groups).filter(([, perms]) => perms.length > 0);
  }, [allPermissions]);


  if (isSuperAdmin) {
    return (
      <Alert variant="default" className="bg-blue-50 border-blue-200 text-blue-800">
        <ShieldAlert className="h-4 w-4 !text-blue-800" />
        <AlertTitle>Rol de Super Administrador</AlertTitle>
        <AlertDescription>
          Este rol tiene acceso total y sin restricciones a todas las funcionalidades del sistema. Sus permisos no pueden ser modificados.
        </AlertDescription>
      </Alert>
    );
  }

  const allSelected = allPermissions.length > 0 && selectedPermissions.size === allPermissions.length;

  return (
    <form onSubmit={handleSubmit}>
        <div className="space-y-4">
            <div className="flex items-center space-x-2 p-3 bg-muted rounded-md border">
                <Checkbox
                    id="select-all"
                    checked={allSelected}
                    onCheckedChange={handleSelectAll}
                    aria-label="Seleccionar todo"
                />
                <Label htmlFor="select-all" className="font-semibold text-base">
                    Seleccionar Todos los Permisos
                </Label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
                {groupedPermissions.map(([groupName, permissions]) => {
                    const groupPermissionIds = permissions.map(p => p.id);
                    const areAllInGroupSelected = groupPermissionIds.every(p => selectedPermissions.has(p));
                    
                    return (
                        <Card key={groupName} className="flex flex-col h-full">
                            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-base">{groupName}</CardTitle>
                                 <Checkbox
                                    checked={areAllInGroupSelected}
                                    onCheckedChange={(checked) => handleSelectGroup(groupPermissionIds, !!checked)}
                                    aria-label={`Seleccionar todo en ${groupName}`}
                                />
                            </CardHeader>
                            <CardContent className="flex-grow">
                                <ScrollArea className="h-48 pr-3">
                                    <div className="space-y-3 pt-2">
                                        {permissions.map(permission => (
                                            <div key={permission.id} className="flex items-start gap-3">
                                                <Checkbox
                                                    id={permission.id}
                                                    checked={selectedPermissions.has(permission.id)}
                                                    onCheckedChange={(checked) => handlePermissionChange(permission.id, !!checked)}
                                                    aria-label={permission.name}
                                                    className="mt-1"
                                                />
                                                <div className="grid gap-0.5 leading-none">
                                                    <Label htmlFor={permission.id} className="text-sm font-medium cursor-pointer">
                                                        {permission.name}
                                                    </Label>
                                                    <p className="text-xs text-muted-foreground">
                                                        {permission.description}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </ScrollArea>
                            </CardContent>
                        </Card>
                    )
                })}
            </div>

            {!isSubmittingForParent && (
                <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Guardar Cambios
                    </Button>
                </div>
            )}
        </div>
    </form>
  );
}
