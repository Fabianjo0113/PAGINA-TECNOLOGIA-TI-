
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

interface PermissionsFormProps {
  initialPermissions: string[];
  allPermissions: Permission[];
  onSubmit: (updatedPermissions: string[]) => Promise<void> | void;
  isLoading?: boolean;
  isSubmittingForParent?: boolean; // New prop
}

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSubmittingForParent) {
        onSubmit(Array.from(selectedPermissions));
    }
  };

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
  const isIndeterminate = selectedPermissions.size > 0 && selectedPermissions.size < allPermissions.length;

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>Asignación de Permisos</CardTitle>
          <CardDescription>Selecciona los permisos que este rol debe tener.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2 p-3 bg-muted rounded-md">
            <Checkbox
              id="select-all"
              checked={allSelected}
              onCheckedChange={handleSelectAll}
              aria-label="Seleccionar todo"
            />
            <Label htmlFor="select-all" className="font-semibold">
              Seleccionar Todos los Permisos
            </Label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {allPermissions.map(permission => (
              <div key={permission.id} className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                <Checkbox
                  id={permission.id}
                  checked={selectedPermissions.has(permission.id)}
                  onCheckedChange={(checked) => handlePermissionChange(permission.id, !!checked)}
                  aria-label={permission.name}
                />
                <div className="grid gap-1.5 leading-none">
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
        </CardContent>
        {!isSubmittingForParent && (
            <CardFooter>
            <Button type="submit" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Guardar Cambios
            </Button>
            </CardFooter>
        )}
      </Card>
    </form>
  );
}
