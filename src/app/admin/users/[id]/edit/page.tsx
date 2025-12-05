
"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter, notFound } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserProfileSchema, type UserProfileData } from '@/lib/schema';
import { getUserProfile, updateUserProfileByAdmin, getRolesAndPermissions } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from "@/hooks/use-toast";
import Link from 'next/link';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { z } from 'zod';
import { Checkbox } from '@/components/ui/checkbox';

const AdminEditUserSchema = z.object({
  role: z.array(z.string()).refine(value => value.some(item => item), {
    message: "Tienes que seleccionar al menos un rol.",
  }),
});

type AdminEditUserFormValues = z.infer<typeof AdminEditUserSchema>;

export default function AdminEditUserPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { toast } = useToast();
  const id = params.id;

  const [user, setUser] = useState<UserProfileData | null>(null);
  const [allRoles, setAllRoles] = useState<{ id: string, name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);
  
  const form = useForm<AdminEditUserFormValues>({
    resolver: zodResolver(AdminEditUserSchema),
    defaultValues: {
      role: [],
    }
  });

  useEffect(() => {
    async function fetchData() {
      if (!id) return;
      
      const [userData, rolesData] = await Promise.all([
        getUserProfile(id),
        getRolesAndPermissions()
      ]);

      if (!userData) {
        notFound();
        return;
      }
      
      setUser(userData);
      setAllRoles(rolesData.roles);

      // User roles can be a string or an array for backward compatibility
      const userRolesArray = Array.isArray(userData.role) ? userData.role : (userData.role ? [userData.role] : []);
      form.reset({ role: userRolesArray });

      setIsPageLoading(false);
    }
    fetchData();
  }, [id, form]);

  const handleSave = async (data: AdminEditUserFormValues) => {
    setIsLoading(true);
    const result = await updateUserProfileByAdmin(id, { role: data.role });
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Usuario Actualizado",
        description: `Los roles de ${user?.displayName} han sido actualizados.`,
      });
      router.push(`/admin/users`);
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
        title={`Editar Roles de: ${user.displayName}`}
        description="Asigna uno o más roles para definir los permisos del usuario."
      />
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSave)}>
          <Card>
            <CardHeader>
              <CardTitle>Asignación de Roles</CardTitle>
              <CardDescription>
                Un usuario tendrá la suma de todos los permisos de los roles que tenga asignados.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="role"
                render={() => (
                  <FormItem>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {allRoles.map((role) => (
                        <FormField
                          key={role.id}
                          control={form.control}
                          name="role"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={role.id}
                                className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4 hover:bg-accent hover:text-accent-foreground"
                              >
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(role.id)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([...(field.value || []), role.id])
                                        : field.onChange(
                                            (field.value || []).filter(
                                              (value) => value !== role.id
                                            )
                                          )
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="font-normal capitalize cursor-pointer">
                                  {role.name}
                                </FormLabel>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                <Button asChild variant="outline" type="button"><Link href={`/admin/users`}>Cancelar</Link></Button>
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
