
"use client";

import { getUsers, getUserProfile, deleteUserProfile } from '@/lib/actions';
import type { UserProfileData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Users, Eye, PlusCircle, Loader2, Trash2, MoreHorizontal, Info } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState, useEffect } from 'react';
import AdminUsersLoading from './loading';
import { ProfileDialog } from '@/components/profile-dialog';
import { useToast } from "@/hooks/use-toast";


const getInitials = (name?: string | null) => {
  if (!name) return 'U';
  const names = name.split(' ');
  const initials = names.map((n) => n[0]).join('');
  return initials.substring(0, 2).toUpperCase();
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [userToDelete, setUserToDelete] = useState<UserProfileData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedUserForDialog, setSelectedUserForDialog] = useState<UserProfileData | null>(null);
  const { toast } = useToast();

  const fetchUsers = async () => {
    const userList = await getUsers();
    setUsers(userList);
    setLoading(false);
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    const result = await deleteUserProfile(userToDelete.id!);
    setIsDeleting(false);

    if (result.success) {
      toast({ title: "Usuario Eliminado", description: `El perfil de ${userToDelete.displayName} ha sido eliminado.` });
      setUserToDelete(null);
      await fetchUsers(); // Refresh the list
    } else {
      toast({ title: "Error", description: result.error || "No se pudo eliminar el perfil.", variant: "destructive" });
    }
  };
  
  if (loading) {
    return <AdminUsersLoading />;
  }

  return (
    <>
      <div className="w-full space-y-6">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <Dialog>
                <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight">Gestionar Usuarios</h1>
                    <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Info className="h-5 w-5 text-muted-foreground" />
                        </Button>
                    </DialogTrigger>
                </div>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Gestionar Usuarios</DialogTitle>
                        <DialogDescription>
                            Administra los usuarios registrados en el portal.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button">Cerrar</Button>
                        </DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Button asChild>
                <Link href="/signup">
                    <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Usuario
                </Link>
            </Button>
        </header>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users />
              <span>Usuarios Registrados ({users.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Fecha de Registro</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map(user => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={user.photoURL ?? undefined} />
                          <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{user.displayName || 'N/A'}</span>
                      </div>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.cargo ? <Badge variant="secondary">{user.cargo}</Badge> : 'N/A'}</TableCell>
                    <TableCell>{user.createdAt ? format(new Date(user.createdAt), "dd 'de' MMM, yyyy", { locale: es }) : 'N/A'}</TableCell>
                    <TableCell className="text-right">
                        <Dialog onOpenChange={(isOpen) => !isOpen && setSelectedUserForDialog(null)}>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                        <span className="sr-only">Abrir menú</span>
                                        <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DialogTrigger asChild onClick={() => setSelectedUserForDialog(user)}>
                                      <DropdownMenuItem>
                                          <Eye className="mr-2 h-4 w-4" /> Ver Perfil
                                      </DropdownMenuItem>
                                    </DialogTrigger>
                                    <DropdownMenuItem onClick={() => setUserToDelete(user)} className="text-destructive focus:text-destructive">
                                        <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            {selectedUserForDialog && selectedUserForDialog.id === user.id && (
                               <ProfileDialog user={selectedUserForDialog} onClose={() => { setSelectedUserForDialog(null); fetchUsers(); }} />
                            )}
                        </Dialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

       <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro de eliminar este usuario?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará el perfil de <strong>{userToDelete?.displayName}</strong> de la base de datos. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
              {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
