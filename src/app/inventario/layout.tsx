
"use client";

import { usePathname, useRouter } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const regions = [
  { slug: 'general', name: 'General' },
  { slug: 'atlantico', name: 'ATLANTICO' },
  { slug: 'magdalena', name: 'MAGDALENA' },
  { slug: 'bolivar', name: 'BOLÍVAR' },
  { slug: 'cordoba', name: 'CÓRDOBA' },
  { slug: 'concepcion', name: 'CONCEPCION' },
  { slug: 'sucre', name: 'SUCRE' },
];

export default function InventoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  
  // Determine the active main tab. Works for nested routes like /inventario/bolivar/norte
  const currentMainSlug = pathname.split('/')[2] || 'general';
  
  const onTabChange = (slug: string) => {
      router.push(`/inventario/${slug}`);
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h1 className="text-3xl font-bold">Inventario de Equipos</h1>
      </div>
      <Tabs value={currentMainSlug} onValueChange={onTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 h-auto">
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
