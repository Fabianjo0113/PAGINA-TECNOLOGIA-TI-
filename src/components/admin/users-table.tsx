
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { type UserProfileData, deleteUserProfile, getRolesAndPermissions, updateUserProfileByAdmin, type RoleData } from '@/lib/actions';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Eye, Trash2, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ProfileDialog } from '@/components/profile-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';


const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

interface UsersTableProps {
    users: UserProfileData[];
}

export function UsersTable({ users: initialUsers }: UsersTableProps) {
    const [users, setUsers] = useState<UserProfileData[]>(initialUsers);
    const [userToDelete, setUserToDelete] = useState<UserProfileData | null>(null);
    const [userToView, setUserToView] = useState<UserProfileData | null>(null);
    const [roles, setRoles] = useState<RoleData[]>([]);
    const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        setUsers(initialUsers);
    }, [initialUsers]);
    
    useEffect(() => {
        const fetchRoles = async () => {
            const { roles: fetchedRoles } = await getRolesAndPermissions();
            setRoles(fetchedRoles);
        };
        fetchRoles();
    }, []);
    
    const handleRoleChange = async (userId: string, newRole: string) => {
        setUpdatingRoleId(userId);
        const result = await updateUserProfileByAdmin(userId, { role: newRole });
        if (result.success) {
            setUsers(prevUsers => prevUsers.map(u => u.id === userId ? { ...u, role: newRole } : u));
            toast({ title: "Rol Actualizado", description: "El rol del usuario ha sido actualizado." });
        } else {
            toast({ title: "Error", description: result.error || "No se pudo actualizar el rol.", variant: "destructive" });
        }
        setUpdatingRoleId(null);
    };

    const handleDelete = async () => {
        if (!userToDelete) return;
        const result = await deleteUserProfile(userToDelete.id!);
        if (result.success) {
            toast({ title: "Usuario Eliminado", description: `El usuario ${userToDelete.displayName} ha sido eliminado.` });
            setUsers(prevUsers => prevUsers.filter(u => u.id !== userToDelete.id));
        } else {
            toast({ title: "Error", description: result.error || "No se pudo eliminar el usuario.", variant: "destructive" });
        }
        setUserToDelete(null);
    };

    return (
        <>
            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Usuario</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Cargo</TableHead>
                                <TableHead className="w-[200px]">Rol</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.map(user => (
                                <TableRow key={user.id}>
                                    <TableCell className="font-medium">
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                <AvatarImage src={user.photoURL ?? undefined} />
                                                <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                                            </Avatar>
                                            <button onClick={() => setUserToView(user)} className="hover:underline">{user.displayName || 'N/A'}</button>
                                        </div>
                                    </TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell>{user.cargo || 'No especificado'}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Select
                                                value={user.role}
                                                onValueChange={(newRole) => handleRoleChange(user.id!, newRole)}
                                                disabled={updatingRoleId === user.id}
                                            >
                                                <SelectTrigger className="capitalize">
                                                    <SelectValue placeholder="Seleccionar rol..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {roles.map(role => (
                                                        <SelectItem key={role.id} value={role.id} className="capitalize">{role.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            {updatingRoleId === user.id && <Loader2 className="h-4 w-4 animate-spin" />}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Abrir menú</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onSelect={() => setUserToView(user)}>
                                                    <Eye className="mr-2 h-4 w-4" /> Ver Perfil
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setUserToDelete(user)}>
                                                    <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Dialog open={!!userToView} onOpenChange={(isOpen) => !isOpen && setUserToView(null)}>
                <DialogContent className="max-w-4xl">
                    {userToView && <ProfileDialog user={userToView} onClose={() => setUserToView(null)} />}
                </DialogContent>
            </Dialog>

            <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acción eliminará permanentemente al usuario <strong>{userToDelete?.displayName}</strong>.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                    Confirmar Eliminación
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
