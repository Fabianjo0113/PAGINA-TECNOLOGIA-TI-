
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight, BookOpenText, FileText, Home, Landmark, LucideIcon, Presentation, Settings, ShoppingCart, Truck, Users, Wrench, Package, Archive, FilePlus, List, PackageOpen, FileSignature, Calendar, Globe, KeyRound, Palette, Cloud, Mail, Trash2, LayoutDashboard, Wand2, Bot, Plane, ClipboardList, Briefcase, Store } from 'lucide-react';

interface MenuItem {
    href: string;
    label: string;
    icon: LucideIcon;
    description: string;
    adminOnly: boolean;
}

const menuItems: MenuItem[] = [
  { href: '/mantenimiento/cronograma', label: 'Mantenimiento', icon: Wrench, description: 'Gestiona inventario y actas de mantenimiento.', adminOnly: false },
  { href: '/gestion-actas/informe-tecnico/historial', label: 'Gestión de Actas', icon: FileText, description: 'Administra actas de entrega, retiro e informes.', adminOnly: true },
  { href: '/curso-induccion', label: 'Curso de Inducción', icon: BookOpenText, description: 'Capacitación para nuevos integrantes del equipo.', adminOnly: false },
  { href: '/tutoriales', label: 'Tutoriales', icon: Users, description: 'Guías prácticas para el uso de herramientas.', adminOnly: true },
  { href: '/presentacion', label: 'Presentación', icon: Presentation, description: 'Documentación y presentación del proyecto.', adminOnly: true },
  { href: '/utilidades/telepresencia', label: 'Utilidades', icon: Settings, description: 'Herramientas adicionales y reportes.', adminOnly: true },
  { href: '/remisiones/historial', label: 'Remisiones', icon: Truck, description: 'Crea y consulta guías de remisión.', adminOnly: true },
  { href: '/financiera/viaticos/historial', label: 'Financiera', icon: Landmark, description: 'Gestiona solicitudes y tablas de viáticos.', adminOnly: false },
  { href: '/elab', label: 'e-lab Tienda', icon: ShoppingCart, description: 'Compra componentes y gestiona pedidos.', adminOnly: true },
  { href: '/admin/users', label: 'Administración', icon: Settings, description: 'Gestiona usuarios y líderes de proceso.', adminOnly: true },
];


export default function MainMenuPage() {
    return (
        <div
            className="w-full min-h-full flex flex-col items-center justify-center"
            style={{
                backgroundImage: "url('https://i.ibb.co/VYSxwZdQ/9744.png')",
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
            }}
        >
            <header 
                className="relative text-center w-full overflow-hidden h-64 flex flex-col justify-center items-center text-white p-4"
            >
                <Image
                    src="https://i.ibb.co/k248SrG2/descarga-3.png"
                    alt="Encabezado del Portal de TI"
                    layout="fill"
                    objectFit="cover"
                    className="z-0"
                    data-ai-hint="header image"
                />
                <div className="relative z-10 p-6 rounded-lg bg-black/20 backdrop-blur-sm">
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                        Bienvenidos al Portal de TI
                    </h1>
                    <p className="mt-2 text-lg md:text-xl">
                        Tu punto de acceso a herramientas, recursos y soporte.
                    </p>
                </div>
            </header>
            
            <div className="w-full max-w-6xl mx-auto p-4 md:p-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {menuItems.map((item) => (
                        <Card key={item.href} className="flex flex-col group hover:border-primary transition-all duration-300 hover:shadow-xl hover:-translate-y-2">
                           <CardHeader>
                               <div className="bg-primary/10 text-primary w-fit p-3 rounded-full mb-4">
                                  <item.icon className="h-8 w-8" />
                              </div>
                              <CardTitle>{item.label}</CardTitle>
                              <CardDescription>{item.description}</CardDescription>
                           </CardHeader>
                           <CardContent className="flex-grow flex items-end">
                               <Button asChild variant="outline" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                                  <Link href={item.href}>
                                      Acceder <ArrowRight className="ml-2 h-4 w-4" />
                                  </Link>
                               </Button>
                           </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}

