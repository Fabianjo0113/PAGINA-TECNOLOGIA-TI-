
"use client";

import React, { useEffect, useState } from 'react';
import { getUsers, type UserProfileData } from '@/lib/actions/users';
import { PageHeader } from '@/components/page-header';
import { UsersTable } from '@/components/admin/users-table';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { UserPlus, Shield, Pencil } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { SignupForm } from '@/components/signup-form';
import { RolesMatrix } from '@/components/admin/roles-matrix';
import { useRouter } from 'next/navigation';

interface AdminUsersPageClientProps {
    initialUsers: UserProfileData[];
}

function UsersTableLoading() {
    return (
        <div className="space-y-4">
            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead><Skeleton className="h-5 w-24" /></TableHead>
                            <TableHead><Skeleton className="h-5 w-40" /></TableHead>
                            <TableHead><Skeleton className="h-5 w-32" /></TableHead>
                            <TableHead><Skeleton className="h-5 w-20" /></TableHead>
                            <TableHead className="w-20"><Skeleton className="h-5 w-16" /></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {[...Array(5)].map((_, i) => (
                            <TableRow key={i}>
                                <TableCell><div className="flex items-center gap-3"><Skeleton className="h-10 w-10 rounded-full" /><Skeleton className="h-5 w-24" /></div></TableCell>
                                <TableCell><Skeleton className="h-5 w-full" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-full" /></TableCell>
                                <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded-md" /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

export function AdminUsersPageClient({ initialUsers }: AdminUsersPageClientProps) {
    const [users, setUsers] = useState<UserProfileData[]>(initialUsers);
    const [loading, setLoading] = useState(false);
    const [isSignupModalOpen, setIsSignupModalOpen] = useState(false);
    const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false);
    const router = useRouter();

    useEffect(() => {
        setUsers(initialUsers);
    }, [initialUsers]);
    
    const handleSignupSuccess = () => {
        setIsSignupModalOpen(false);
        // This will re-fetch the data on the server component and update the client component
        router.refresh(); 
    };
    
    const handleUserUpdate = () => {
        // This will re-fetch the data on the server component and update the client component
        router.refresh();
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Gestión de Usuarios"
                description="Visualiza y administra los usuarios registrados en el portal."
            >
                 <Dialog open={isPermissionsModalOpen} onOpenChange={setIsPermissionsModalOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline" className="bg-[#2a2a2a] text-white hover:bg-gray-700">
                          <Shield className="mr-2 h-4 w-4" />
                          Permisos y Roles
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-7xl max-h-[90vh] flex flex-col p-0">
                       <DialogHeader className="p-6 pb-0">
                         <DialogTitle>Gestión de Roles y Permisos</DialogTitle>
                         <DialogDescription>Visualiza y edita qué roles tienen acceso a cada módulo del portal.</DialogDescription>
                       </DialogHeader>
                        <div className="flex-grow overflow-y-auto px-6">
                           <RolesMatrix />
                        </div>
                    </DialogContent>
                 </Dialog>
                 <Dialog open={isSignupModalOpen} onOpenChange={setIsSignupModalOpen}>
                    <DialogTrigger asChild>
                        <Button className="bg-[#2a2a2a] text-white hover:bg-gray-700">
                            <UserPlus className="mr-2 h-4 w-4" />
                            Nuevo Usuario
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                        <DialogTitle>Crear Nueva Cuenta</DialogTitle>
                        <DialogDescription>
                            Completa los detalles para registrar un nuevo usuario.
                        </DialogDescription>
                        </DialogHeader>
                        <div className="py-4">
                            <SignupForm onSignupSuccess={handleSignupSuccess} />
                        </div>
                    </DialogContent>
                </Dialog>
            </PageHeader>
            {loading ? <UsersTableLoading /> : <UsersTable users={users} onUserUpdate={handleUserUpdate} />}
        </div>
    );
}
