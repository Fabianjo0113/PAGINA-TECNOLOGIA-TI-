
"use client";

import { usePathname, useRouter } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { PlusCircle, BarChart, Download, Upload, Search } from 'lucide-react';
import Link from 'next/link';
import { Input } from '@/components/ui/input';

const regions = [
  { slug: 'general', name: 'General' },
  { slug: 'atlantico', name: 'ATLANTICO' },
  { slug: 'magdalena', name: 'MAGDALENA' },
  { slug: 'bolivar-norte', name: 'BOLIVAR NORTE' },
  { slug: 'bolivar-sur', name: 'BOLIVAR SUR' },
  { slug: 'bolivar-centro', name: 'BOLIVAR CENTRO' },
  { slug: 'concepcion', name: 'CONCEPCION' },
  { slug: 'sucre', name: 'SUCRE' },
  { slug: 'cordoba-bajo-sinu', name: 'CORDOBA BAJO SINU' },
  { slug: 'cordoba-alto-sinu', name: 'CORDOBA ALTO SINU' },
];

export default function InventoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  
  const currentSlug = pathname.split('/').pop() || 'general';
  
  const onTabChange = (slug: string) => {
      router.push(`/inventario/${slug}`);
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h1 className="text-3xl font-bold">Inventario de Equipos</h1>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* The search functionality will be in the general page, not in the layout */}
          </div>
      </div>
      <Tabs value={currentSlug} onValueChange={onTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-10 h-auto">
          {regions.map(region => (
            <TabsTrigger key={region.slug} value={region.slug}>
              {region.name}
            </TabsTrigger>
          ))}
        </TabsList>
        
        <div className="mt-6">
            {children}
        </div>
      </Tabs>
    </div>
  );
}
