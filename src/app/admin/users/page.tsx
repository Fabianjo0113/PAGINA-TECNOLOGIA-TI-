
"use client";

import { getUsers, getUserProfile } from '@/lib/actions';
import type { UserProfileData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Users, Eye, PlusCircle, Loader2, Mail, Phone, MapPin, Briefcase, Calendar, Building, Pencil } from 'lucide-react';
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
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useState, useEffect } from 'react';
import AdminUsersLoading from './loading';


const getInitials = (name: string | null | undefined) => {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<UserProfileData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    async function fetchUsers() {
      const userList = await getUsers();
      setUsers(userList);
      setLoading(false);
    }
    fetchUsers();
  }, []);

  const handleViewUser = (user: UserProfileData) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };
  
  if (loading) {
    return <AdminUsersLoading />;
  }

  return (
    <>
      <div className="w-full">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Gestión de Usuarios</h1>
          <Button asChild>
              <Link href="/signup">
                  <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Usuario
              </Link>
          </Button>
        </div>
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
                      <Button variant="outline" size="sm" onClick={() => handleViewUser(user)}>
                        <Eye className="mr-2 h-4 w-4" /> Ver
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-2xl">
          {selectedUser ? (
            <>
              <DialogHeader>
                <div className="flex items-start gap-4">
                    <Avatar className="h-16 w-16 border">
                        <AvatarImage src={selectedUser.photoURL ?? undefined} />
                        <AvatarFallback className="text-xl">{getInitials(selectedUser.displayName)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <DialogTitle className="text-2xl">{selectedUser.displayName || 'Usuario sin nombre'}</DialogTitle>
                        <DialogDescription>{selectedUser.email}</DialogDescription>
                         {selectedUser.cargo && <Badge variant="secondary" className="mt-2">{selectedUser.cargo}</Badge>}
                    </div>
                </div>
              </DialogHeader>
              <div className="py-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                  <div className="flex items-center gap-3"><Phone className="h-5 w-5 text-muted-foreground" /><span>{selectedUser.phoneNumber || <span className="text-muted-foreground italic">No especificado</span>}</span></div>
                  <div className="flex items-center gap-3"><MapPin className="h-5 w-5 text-muted-foreground" /><span>{selectedUser.location || <span className="text-muted-foreground italic">No especificado</span>}</span></div>
                  <div className="flex items-center gap-3"><Building className="h-5 w-5 text-muted-foreground" /><span>{selectedUser.regional || <span className="text-muted-foreground italic">No especificado</span>}</span></div>
                  <div className="flex items-center gap-3"><Briefcase className="h-5 w-5 text-muted-foreground" /><span>{selectedUser.cargo || <span className="text-muted-foreground italic">No especificado</span>}</span></div>
                  <div className="flex items-center gap-3 col-span-2"><Calendar className="h-5 w-5 text-muted-foreground" /><span>Miembro desde {selectedUser.createdAt ? format(new Date(selectedUser.createdAt), "dd 'de' MMMM, yyyy", { locale: es }) : 'N/A'}</span></div>
              </div>
              <DialogFooter>
                 <Button asChild variant="outline">
                    <Link href={`/admin/users/${selectedUser.id}/edit`}>
                        <Pencil className="mr-2 h-4 w-4" /> Editar Perfil
                    </Link>
                </Button>
                <Button asChild>
                   <a href={`mailto:${selectedUser.email}`}><Mail className="mr-2 h-4 w-4" /> Contactar</a>
                </Button>
              </DialogFooter>
            </>
          ) : (
             <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
             </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
