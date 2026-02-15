"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getRoleById, getRolesAndPermissions, updateRolePermissions } from '@/lib/actions/users';
import type { RoleData, Permission } from '@/lib/schema';
import { PermissionsForm } from '@/components/permissions-form';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { AppShell } from '@/components/app-shell';

function EditRolePageComponent() {
  const params = useParams<{ role: string }>();
  const router = useRouter();
  const { toast } = useToast();
  
  const [role, setRole] = useState<RoleData | null>(null);
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const data = await getRolesAndPermissions();
      const currentRole = data.roles.find(r => r.id === params.role);
      
      if (!currentRole) {
        toast({ title: "Error", description: "El rol no fue encontrado.", variant: "destructive" });
        router.push('/admin/permisos');
        return;
      }
      
      setRole(currentRole);
      setAllPermissions(data.permissions);
      setLoading(false);
    };
    fetchData();
  }, [params.role, router, toast]);

  const handleSave = async (updatedPermissions: string[]) => {
    if (!role) return;
    
    setIsSaving(true);
    const result = await updateRolePermissions(role.id, updatedPermissions);
    setIsSaving(false);
    
    if (result.success) {
      toast({ title: "Permisos Actualizados", description: `Se guardaron los nuevos permisos para el rol ${role.name}.` });
      router.push('/admin/permisos');
    } else {
      toast({ title: "Error", description: result.error || "No se pudieron guardar los cambios.", variant: "destructive" });
    }
  };

  if (loading || !role) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Editar Permisos para "{role.name}"</h1>
          <p className="text-muted-foreground">{role.description}</p>
        </header>
         <Button asChild variant="outline">
            <Link href="/admin/permisos">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver
            </Link>
        </Button>
      </div>
      <PermissionsForm
        initialPermissions={role.permissions}
        allPermissions={allPermissions}
        onSubmit={handleSave}
        isLoading={isSaving}
      />
    </div>
  );
}

export default function EditRolePage() {
    return (
        <AppShell>
            <EditRolePageComponent />
        </AppShell>
    );
}
