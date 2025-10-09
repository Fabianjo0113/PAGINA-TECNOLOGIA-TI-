"use client";

import Link from 'next/link';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { Search, MapPin } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function ElabHeader() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      router.push(`/elab?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <header className="bg-gradient-to-r from-blue-700 to-green-400 pt-2 shadow-inner -mx-4 -mt-8 sm:-mx-6 sm:-mt-8 md:-mx-8 mb-8">
        <div className="container mx-auto px-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
              <div className="flex-shrink-0">
                <Link href="/elab">
                    <Image src="https://i.ibb.co/WpzHbwty/LOGO-CON-FONDO.png" alt="e-lab logo" width={120} height={40} className="object-contain" data-ai-hint="logo company" />
                </Link>
              </div>
              <form onSubmit={handleSearch} className="flex-grow w-full sm:max-w-2xl relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
                  <Input 
                    placeholder="Buscar productos, marcas y más..." 
                    className="pl-10 h-10 rounded-md shadow-sm border-none focus-visible:ring-1 focus-visible:ring-primary w-full"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
              </form>
               <div className="hidden md:flex items-center gap-2 text-sm text-white">
                  <MapPin className="h-5 w-5" />
                  <div>
                      <p className="text-xs">Enviar a</p>
                      <p className="font-semibold">Oficina Principal</p>
                  </div>
               </div>
            </div>
            <nav className="mt-2 flex items-center justify-between text-xs text-gray-200">
              <div className="flex items-center gap-4">
                  <Link href="/elab" className="hover:text-white">Categorías</Link>
                  <Link href="/admin/elab/orders" className="hover:text-white">Mis Pedidos</Link>
              </div>
              <div className="flex items-center gap-4">
                  <Link href="/perfil" className="hover:text-white">Mi Perfil</Link>
              </div>
            </nav>
        </div>
    </header>
  );
}
