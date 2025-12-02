
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, Shield, User, Users, Edit } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { getRolesAndPermissions } from '@/lib/actions';
import type { RoleData, Permission } from '@/lib/schema';
import Link from 'next/link';

// Component for managing survey questions
function RolesTab() {
    const [rolesData, setRolesData] = useState<RoleData[]>([]);
    const [permissionsData, setPermissionsData] = useState<Permission[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            const data = await getRolesAndPermissions();
            setRolesData(data.roles);
            setPermissionsData(data.permissions);
            setLoading(false);
        };
        fetchData();
    }, []);

    if (loading) {
        return <p>Cargando roles y permisos...</p>;
    }

    return (
        <Accordion type="single" collapsible className="w-full">
            {rolesData.map(role => (
                <AccordionItem value={role.id} key={role.id}>
                    <AccordionTrigger className="hover:bg-muted/50 px-4 rounded-md">
                        <div className="flex items-center gap-3">
                            <Shield className="h-5 w-5 text-primary" />
                            <div className="text-left">
                                <p className="font-semibold">{role.name}</p>
                                <p className="text-xs text-muted-foreground">{role.description}</p>
                            </div>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className="p-4 bg-background border rounded-b-md">
                        <div className="flex justify-between items-start">
                            <h4 className="font-medium mb-2">Permisos Asignados:</h4>
                             <Button asChild variant="outline" size="sm">
                                <Link href={`/admin/permisos/${role.id}`}>
                                    <Edit className="mr-2 h-3 w-3" /> Editar Permisos
                                </Link>
                            </Button>
                        </div>
                        {role.permissions.includes("*") ? (
                            <div className="flex items-center gap-2 p-2 rounded-md bg-green-50 border border-green-200 text-green-700 mt-2">
                                <Check className="h-4 w-4"/>
                                <p className="text-sm">Este rol tiene <strong>acceso total</strong> a todas las funcionalidades del sistema.</p>
                            </div>
                        ) : (
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                                {permissionsData.map(p => (
                                    <li key={p.id} className="flex items-start gap-2 p-2 rounded-md transition-colors hover:bg-muted/50">
                                        {role.permissions.includes(p.id) ? 
                                            <Check className="h-4 w-4 mt-0.5 text-green-600 flex-shrink-0" /> : 
                                            <div className="h-4 w-4 flex-shrink-0" />
                                        }
                                        <div>
                                            <p className="text-sm font-medium">{p.name}</p>
                                            <p className="text-xs text-muted-foreground">{p.description}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </AccordionContent>
                </AccordionItem>
            ))}
        </Accordion>
    );
};

const UsuariosTab = () => {
    // Aquí iría la lógica para obtener y mostrar los usuarios
    return (
        <Card>
            <CardHeader>
                <CardTitle>Asignación de Roles</CardTitle>
                <CardDescription>Visualiza y modifica los roles asignados a cada usuario del sistema.</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-center text-muted-foreground py-8">La gestión de roles por usuario estará disponible próximamente.</p>
            </CardContent>
        </Card>
    );
}

export default function PermisosPage() {
    return (
        <div className="space-y-6">
            <PageHeader
                title="Gestión de Permisos y Roles"
                description="Administra lo que cada usuario puede ver y hacer dentro del portal."
            />

            <Tabs defaultValue="roles" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="roles">
                        <Shield className="mr-2 h-4 w-4" />
                        Gestionar por Rol
                    </TabsTrigger>
                    <TabsTrigger value="usuarios">
                        <Users className="mr-2 h-4 w-4" />
                        Gestionar por Usuario
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="roles" className="mt-4">
                    <RolesTab />
                </TabsContent>
                <TabsContent value="usuarios" className="mt-4">
                    <UsuariosTab />
                </TabsContent>
            </Tabs>
        </div>
    );
}
