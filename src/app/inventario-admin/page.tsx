"use client";

import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Package, PlusCircle, MinusCircle, BarChart, FileText } from 'lucide-react';

const menuItems = [
  { href: "/inventario-admin/productos", label: "Productos", icon: Package },
  { href: "/inventario-admin/entradas", label: "Entrada", icon: PlusCircle },
  { href: "/inventario-admin/salidas", label: "Salida", icon: MinusCircle },
  { href: "/inventario-admin/stock", label: "Stock Final", icon: BarChart },
  { href: "/inventario-admin/informes", label: "Informes", icon: FileText },
];

export default function InventarioAdminPage() {
  return (
    <div className="w-full">
        <div 
            className="p-8 rounded-lg mb-8 bg-cover bg-center text-white"
            style={{ backgroundImage: "url('https://i.ibb.co/xSCfT7qv/hardware1.png')" }}
        >
            <h1 className="text-3xl font-bold" style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.5)' }}>
                SIGBA - Inventario de Bodega
            </h1>
            <p className="mt-2 text-lg opacity-90" style={{ textShadow: '1px 1px 3px rgba(0,0,0,0.5)' }}>
                Gestión administrativa de productos, movimientos y reportes institucionales
            </p>
        </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
        {menuItems.map((item) => (
          <Link href={item.href} key={item.href}>
            <Card className="group hover:bg-primary/90 hover:text-primary-foreground transition-all duration-300 hover:-translate-y-2 cursor-pointer h-full flex flex-col justify-center text-center">
              <CardContent className="p-6">
                <item.icon className="h-12 w-12 mx-auto text-primary group-hover:text-white transition-colors" />
                <h3 className="mt-4 text-lg font-semibold">{item.label}</h3>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      
       <footer className="text-center mt-12 text-sm text-muted-foreground">
            <p>Sistema desarrollado para gestión institucional | Versión 1.0</p>
       </footer>
    </div>
  );
}
