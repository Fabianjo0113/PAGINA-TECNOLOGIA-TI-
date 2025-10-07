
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
import { FilePlus, ChevronDown, Wrench, List, ClipboardCheck } from "lucide-react";
import Image from "next/image";
import Link from 'next/link';

export function FinancialCard() {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <div className="group flex flex-col items-center cursor-pointer">
                    <div className="relative w-full h-40 mb-4 rounded-md overflow-hidden">
                        <Image
                            src="https://i.ibb.co/ZRdhRNcr/descarga-31.png"
                            alt="Módulo Financiero"
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                            data-ai-hint="financial planning"
                        />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-800">Módulo Financiero</h3>
                    <p className="text-sm text-muted-foreground mt-2 text-center flex-grow">Crea y gestiona solicitudes de viáticos para tus desplazamientos.</p>
                    <Button variant="outline" className="mt-4">
                        Abrir Menú <ChevronDown className="ml-2 h-4 w-4" />
                    </Button>
                </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>Viáticos</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/financiera">
                        <FilePlus className="mr-2 h-4 w-4" />
                        <span>Nuevo Viático</span>
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/financiera/viaticos/gestion">
                        <Wrench className="mr-2 h-4 w-4" />
                        <span>Gestión de Viáticos</span>
                    </Link>
                </DropdownMenuItem>
                 <DropdownMenuItem asChild>
                    <Link href="/financiera/viaticos/historial">
                        <List className="mr-2 h-4 w-4" />
                        <span>Historial de Viáticos</span>
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/financiera/tabla-viaticos">
                        <ClipboardCheck className="mr-2 h-4 w-4" />
                        <span>Tabla de Viáticos</span>
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
