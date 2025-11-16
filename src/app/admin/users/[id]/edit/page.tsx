
"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter, notFound } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserProfileSchema, type UserProfileData } from '@/lib/schema';
import { getUserProfile, updateUserProfileByAdmin } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { useToast } from "@/hooks/use-toast";
import Link from 'next/link';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { z } from 'zod';

const roles = ['admin', 'lider_proceso', 'financiero', 'tienda_admin', 'tecnico', 'gestor_inventario', 'usuario'];

// We can omit fields that are not editable by the admin from the form schema
const AdminEditUserSchema = UserProfileSchema.pick({
  displayName: true,
  cargo: true,
  role: true,
  regional: true,
});

type AdminEditUserFormValues = z.infer<typeof AdminEditUserSchema>;

export default function AdminEditUserPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { toast } = useToast();
  const id = params.id;

  const [user, setUser] = useState<UserProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);
  
  const form = useForm<AdminEditUserFormValues>({
    resolver: zodResolver(AdminEditUserSchema),
  });

  useEffect(() => {
    async function fetchUser() {
      if (!id) return;
      const userData = await getUserProfile(id);
      if (!userData) {
        notFound();
      } else {
        setUser(userData);
        form.reset({
            displayName: userData.displayName,
            cargo: userData.cargo,
            role: userData.role || 'usuario',
            regional: userData.regional
        });
      }
      setIsPageLoading(false);
    }
    fetchUser();
  }, [id, form]);

  const handleSave = async (data: AdminEditUserFormValues) => {
    setIsLoading(true);
    const result = await updateUserProfileByAdmin(id, data);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Usuario Actualizado",
        description: `Los datos de ${user?.displayName} han sido actualizados.`,
      });
      router.push(`/admin/users/${id}`);
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el perfil del usuario.",
        variant: "destructive",
      });
    }
  };

  if (isPageLoading || !user) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <PageHeader
        title={`Editar Usuario: ${user.displayName}`}
        description="Modifica los roles, permisos y detalles del usuario."
      />
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSave)}>
          <Card>
            <CardHeader>
              <CardTitle>Datos del Perfil</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
               <FormField control={form.control} name="displayName" render={({ field }) => (
                <FormItem><FormLabel>Nombre Completo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <FormField control={form.control} name="cargo" render={({ field }) => (
                  <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="regional" render={({ field }) => (
                  <FormItem><FormLabel>Regional</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <FormField control={form.control} name="role" render={({ field }) => (
                <FormItem>
                  <FormLabel>Rol del Usuario</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar rol..." /></SelectTrigger></FormControl>
                    <SelectContent>
                      {roles.map(role => (
                        <SelectItem key={role} value={role} className="capitalize">{role.replace(/_/g, ' ')}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>El rol define los permisos del usuario en el portal.</FormDescription>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                <Button asChild variant="outline" type="button"><Link href={`/admin/users/${id}`}>Cancelar</Link></Button>
                <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                    <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                    </>
                ) : (
                    <>
                    <Save className="mr-2 h-4 w-4" />
                    Guardar Cambios
                    </>
                )}
                </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </div>
  );
}
