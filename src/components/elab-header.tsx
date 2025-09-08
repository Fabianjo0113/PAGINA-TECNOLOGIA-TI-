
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
      // Redirect to the main shop page with a search query
      router.push(`/elab?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <div className="bg-yellow-300 pt-2 shadow-inner mb-8">
        <header className="container mx-auto px-4">
            <div className="flex items-center justify-between gap-4">
              <Link href="/elab">
                  <Image src="https://i.ibb.co/Xx4Rxfb2/logo.png" alt="e-lab logo" width={120} height={40} className="object-contain" data-ai-hint="logo company" />
              </Link>
              <form onSubmit={handleSearch} className="flex-grow max-w-2xl relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
                  <Input 
                    placeholder="Buscar productos, marcas y más..." 
                    className="pl-10 h-10 rounded-md shadow-sm border-none focus-visible:ring-1 focus-visible:ring-primary"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
              </form>
               <div className="hidden md:flex items-center gap-2 text-sm">
                  <MapPin className="h-5 w-5" />
                  <div>
                      <p className="text-xs">Enviar a</p>
                      <p className="font-semibold">Oficina Principal</p>
                  </div>
               </div>
            </div>
            <nav className="mt-2 flex items-center justify-between text-xs text-gray-600">
              <div className="flex items-center gap-4">
                  <Link href="/elab" className="hover:text-black">Categorías</Link>
                  <Link href="#" className="hover:text-black text-muted-foreground cursor-not-allowed">Ofertas</Link>
                  <Link href="/admin/elab/orders" className="hover:text-black">Mis Pedidos</Link>
              </div>
              <div className="flex items-center gap-4">
                  <Link href="/perfil" className="hover:text-black">Mi Perfil</Link>
              </div>
            </nav>
        </header>
    </div>
  );
}
