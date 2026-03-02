
"use client";

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type UserProfileData, type RoleData } from '@/lib/schema';
import { updateUserProfileByAdmin, getRolesAndPermissions } from '@/lib/actions/users';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Save, Loader2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogFooter } from '../ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

const AdminEditUserSchema = z.object({
  role: z.array(z.string()).refine(value => value.some(role => role), {
    message: "Tienes que seleccionar al menos un rol.",
  }),
});

type AdminEditUserFormValues = z.infer<typeof AdminEditUserSchema>;

interface UserRoleFormProps {
    user: UserProfileData;
    onSuccess: () => void;
}

export function UserRoleForm({ user, onSuccess }: UserRoleFormProps) {
  const { toast } = useToast();
  const [allRoles, setAllRoles] = useState<RoleData[]>([]);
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
      const rolesData = await getRolesAndPermissions();
      setAllRoles(rolesData.roles);
      const userRolesArray = Array.isArray(user.role) ? user.role : (user.role ? [user.role] : []);
      form.reset({ role: userRolesArray });
      setIsPageLoading(false);
    }
    fetchData();
  }, [user, form]);

  const handleSave = async (data: AdminEditUserFormValues) => {
    setIsLoading(true);
    const result = await updateUserProfileByAdmin(user.id!, { role: data.role });
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Usuario Actualizado",
        description: `Los roles de ${user?.displayName} han sido actualizados.`,
      });
      onSuccess();
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el perfil del usuario.",
        variant: "destructive",
      });
    }
  };

  if (isPageLoading) {
    return <div className="flex items-center justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSave)} className="space-y-6 pt-4">
          <Card>
             <CardHeader>
                <CardTitle>Roles Disponibles</CardTitle>
             </CardHeader>
             <CardContent>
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
                                <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4 hover:bg-accent hover:text-accent-foreground has-[:checked]:bg-primary/10 has-[:checked]:border-primary transition-colors">
                                    <FormControl>
                                    <Checkbox
                                        checked={field.value?.includes(role.id)}
                                        onCheckedChange={(checked) => {
                                        return checked
                                            ? field.onChange([...(field.value || []), role.id])
                                            : field.onChange((field.value || []).filter((value) => value !== role.id))
                                        }}
                                    />
                                    </FormControl>
                                    <div className="space-y-1 leading-none">
                                        <FormLabel className="font-normal capitalize cursor-pointer">
                                            {role.name.replace(/_/g, ' ')}
                                        </FormLabel>
                                        <p className="text-xs text-muted-foreground">{role.description}</p>
                                    </div>
                                </FormItem>
                                )
                            }}
                            />
                        ))}
                        </div>
                        <FormMessage className="pt-2"/>
                    </FormItem>
                    )}
                />
             </CardContent>
          </Card>
          <DialogFooter className="gap-2">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</>
              ) : (
                <><Save className="mr-2 h-4 w-4" /> Guardar Cambios</>
              )}
            </Button>
          </DialogFooter>
        </form>
      </Form>
  );
}
