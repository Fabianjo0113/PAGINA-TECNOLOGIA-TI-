"use client";

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { type UserProfileData, deleteUserProfile, getRolesAndPermissions, updateUserProfileByAdmin, type RoleData } from '@/lib/actions/users';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Eye, Trash2, Loader2, Pencil } from 'lucide-react';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import Link from 'next/link';
import { UserRoleForm } from './user-role-form';
import { Skeleton } from '../ui/skeleton';

const ProfileDialog = dynamic(() =>
  import('@/components/profile-dialog').then((mod) => mod.ProfileDialog),
  { ssr: false, loading: () => <div className="p-6"><Skeleton className="h-96 w-full" /></div> }
);


const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

interface UsersTableProps {
    users: UserProfileData[];
    onUserUpdate: () => void;
}

export function UsersTable({ users: initialUsers, onUserUpdate }: UsersTableProps) {
    const [users, setUsers] = useState<UserProfileData[]>(initialUsers || []);
    const [userToDelete, setUserToDelete] = useState<UserProfileData | null>(null);
    const [userToView, setUserToView] = useState<UserProfileData | null>(null);
    const [userToEdit, setUserToEdit] = useState<UserProfileData | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        setUsers(initialUsers || []);
    }, [initialUsers]);
    
    const handleDelete = async () => {
        if (!userToDelete) return;
        const result = await deleteUserProfile(userToDelete.id!);
        if (result.success) {
            toast({ title: "Usuario Eliminado", description: `El usuario ${userToDelete.displayName} ha sido eliminado.` });
            onUserUpdate();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo eliminar el usuario.", variant: "destructive" });
        }
        setUserToDelete(null);
    };

    return (
        <>
            <Card>
                <CardContent className="p-0">
                    <div className="table-responsive">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Usuario</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Cargo</TableHead>
                                    <TableHead>Rol(es)</TableHead>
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
                                            <div className="flex flex-wrap gap-1">
                                                {(Array.isArray(user.role) ? user.role : [user.role || '']).map(roleId => (
                                                     <Badge key={roleId} variant="secondary" className="capitalize">{roleId?.replace(/_/g, ' ') || 'Sin rol'}</Badge>
                                                ))}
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
                                                    <DropdownMenuItem onSelect={() => setUserToEdit(user)}>
                                                        <Pencil className="mr-2 h-4 w-4"/>
                                                        Editar Roles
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
                    </div>
                </CardContent>
            </Card>

            <Dialog open={!!userToView} onOpenChange={(isOpen) => !isOpen && setUserToView(null)}>
                <DialogContent className="max-w-5xl max-h-[90vh]">
                    {userToView && <ProfileDialog user={userToView} onClose={() => { setUserToView(null); onUserUpdate(); }} />}
                </DialogContent>
            </Dialog>

            <Dialog open={!!userToEdit} onOpenChange={(isOpen) => !isOpen && setUserToEdit(null)}>
                <DialogContent>
                     <DialogHeader>
                        <DialogTitle>Editar Roles de: {userToEdit?.displayName}</DialogTitle>
                        <DialogDescription>Asigna uno o más roles para definir los permisos del usuario.</DialogDescription>
                    </DialogHeader>
                    {userToEdit && (
                        <UserRoleForm 
                            user={userToEdit} 
                            onSuccess={() => {
                                setUserToEdit(null);
                                onUserUpdate();
                            }}
                        />
                    )}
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