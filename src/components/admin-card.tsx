"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Settings, Users, LayoutDashboard, Briefcase, ChevronDown, BarChart, Database, Server, Shield, Map } from "lucide-react";
import Image from "next/image";
import Link from 'next/link';

export function AdminCard() {
    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-full">
                        <Settings className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                        <CardTitle>Administración</CardTitle>
                        <CardDescription>Usuarios, roles y sistema.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
                <Link href="/admin/users" className="block p-2 rounded-md hover:bg-muted">Gestión de Usuarios</Link>
                <Link href="/admin/permisos" className="block p-2 rounded-md hover:bg-muted">Permisos y Roles</Link>
                <Link href="/admin/planta-personal" className="block p-2 rounded-md hover:bg-muted">Planta de Personal</Link>
                <Link href="/admin/sedes" className="block p-2 rounded-md hover:bg-muted">Sedes</Link>
                <Link href="/admin/database-info" className="block p-2 rounded-md hover:bg-muted">Información de la Base de Datos</Link>
            </CardContent>
        </Card>
    );
}