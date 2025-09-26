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
import { Users, Eye, PlusCircle, Loader2 } from 'lucide-react';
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
} from "@/components/ui/dialog";
import { useState, useEffect } from 'react';
import AdminUsersLoading from './loading';
import { ProfileDialog } from '@/components/profile-dialog';


const getInitials = (name: string | null | undefined) => {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfileData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<UserProfileData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProfileDialogOpen, setIsProfileDialogOpen] = useState(false);

  const fetchUsers = async () => {
    const userList = await getUsers();
    setUsers(userList);
    setLoading(false);
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleViewUser = (user: UserProfileData) => {
    setSelectedUser(user);
    setIsProfileDialogOpen(true);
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

       {selectedUser && (
        <ProfileDialog 
            user={selectedUser} 
            isOpen={isProfileDialogOpen} 
            onClose={() => {
                setIsProfileDialogOpen(false);
                setSelectedUser(null);
                fetchUsers(); // Re-fetch users after closing dialog in case of edits
            }} 
        />
       )}
    </>
  );
}
