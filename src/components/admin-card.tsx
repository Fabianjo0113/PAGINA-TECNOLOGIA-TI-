
"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Settings, Users, LayoutDashboard, Briefcase, ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from 'next/link';

export function AdminCard() {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <div className="group flex flex-col items-center cursor-pointer">
                    <div className="relative w-full h-40 mb-4 rounded-md overflow-hidden">
                        <Image
                            src="https://i.ibb.co/gFJbb7mb/image.png"
                            alt="Administración"
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                            data-ai-hint="dashboard analytics"
                        />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-800">Administración</h3>
                    <p className="text-sm text-muted-foreground mt-2 text-center flex-grow">Gestiona usuarios, permisos y accede a reportes avanzados de la plataforma.</p>
                    <Button variant="outline" className="mt-4 bg-black text-white hover:bg-black/80">
                        Abrir Menú <ChevronDown className="ml-2 h-4 w-4" />
                    </Button>
                </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>Panel de Administración</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/admin/users">
                        <Users className="mr-2 h-4 w-4" />
                        <span>Gestionar Usuarios</span>
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/dashboard">
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        <span>Reportes</span>
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/admin/lider-proceso">
                        <Briefcase className="mr-2 h-4 w-4" />
                        <span>Líder de Proceso</span>
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
