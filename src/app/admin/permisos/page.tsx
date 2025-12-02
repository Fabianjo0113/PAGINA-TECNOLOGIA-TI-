
"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, Shield, User, Users, Edit } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

// Define roles y permisos (esto vendría de una base de datos o un archivo de configuración)
const roles = {
    admin: {
        name: "Administrador",
        description: "Acceso total a todas las funcionalidades del sistema.",
        permissions: ["*"] // Wildcard para todos los permisos
    },
    tecnico: {
        name: "Técnico de Soporte",
        description: "Acceso a módulos de gestión de actas, inventario y solicitudes.",
        permissions: ["view:inventory", "edit:inventory", "view:actas", "create:actas", "view:elab", "create:orders", "view:remisiones", "create:remisiones"]
    },
    gestor_inventario: {
        name: "Gestor de Inventario",
        description: "Acceso completo a la gestión de inventario y productos.",
        permissions: ["view:inventory", "edit:inventory", "delete:inventory", "view:products", "edit:products"]
    },
    financiero: {
        name: "Financiero",
        description: "Acceso a la gestión y aprobación de viáticos.",
        permissions: ["view:viaticos", "approve:viaticos", "manage:viaticos_table"]
    },
    usuario: {
        name: "Usuario Estándar",
        description: "Acceso limitado a solicitudes y consultas personales.",
        permissions: ["view:profile", "create:prestamo_solicitud"]
    }
};

const allPermissions = [
    { id: "view:inventory", name: "Ver Inventario", description: "Puede ver el listado de equipos." },
    { id: "edit:inventory", name: "Editar Inventario", description: "Puede crear y modificar registros de equipos." },
    { id: "delete:inventory", name: "Eliminar del Inventario", description: "Puede eliminar equipos del inventario." },
    { id: "create:actas", name: "Crear Actas", description: "Puede generar nuevas actas de mantenimiento o entrega." },
    { id: "view:actas", name: "Ver Actas", description: "Puede consultar el historial de todas las actas." },
    { id: "view:elab", name: "Ver Tienda e-lab", description: "Puede ver el catálogo de productos." },
    { id: "create:orders", name: "Crear Pedidos e-lab", description: "Puede realizar pedidos en la tienda e-lab." },
    // ... agregar más permisos detallados
];


const RolesTab = () => {
    return (
      <Accordion type="single" collapsible className="w-full">
        {Object.entries(roles).map(([key, role]) => (
          <AccordionItem value={key} key={key}>
            <AccordionTrigger className="hover:bg-muted/50 px-4 rounded-md">
                <div className="flex items-center gap-3">
                    <Shield className="h-5 w-5 text-primary" />
                    <div>
                        <p className="font-semibold text-left">{role.name}</p>
                        <p className="text-xs text-muted-foreground text-left">{role.description}</p>
                    </div>
                </div>
            </AccordionTrigger>
            <AccordionContent className="p-4 bg-background border rounded-b-md">
              <h4 className="font-medium mb-2">Permisos Asignados:</h4>
              {role.permissions.includes("*") ? (
                  <div className="flex items-center gap-2 p-2 rounded-md bg-green-50 border border-green-200 text-green-700">
                      <Check className="h-4 w-4"/>
                      <p className="text-sm">Este rol tiene <strong>acceso total</strong> a todas las funcionalidades del sistema.</p>
                  </div>
              ) : (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {allPermissions.map(p => (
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
