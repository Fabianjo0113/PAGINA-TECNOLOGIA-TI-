
"use client";

import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardHeader } from '@/components/ui/card';

const regions = [
  { slug: 'general', name: 'General', color: 'sky' },
  { slug: 'atlantico', name: 'Atlantico', color: 'emerald' },
  { slug: 'magdalena', name: 'Magdalena', color: 'amber' },
  {
    slug: 'bolivar',
    name: 'Bolívar',
    color: 'rose',
    subRegions: [
      { slug: 'bolivar/norte', name: 'Bolívar Norte' },
      { slug: 'bolivar/centro', name: 'Bolívar Centro' },
      { slug: 'bolivar/sur', name: 'Bolívar Sur' },
    ]
  },
  {
    slug: 'cordoba',
    name: 'Córdoba',
    color: 'indigo',
    subRegions: [
      { slug: 'cordoba/bajo-sinu', name: 'Córdoba Bajo Sinú' },
      { slug: 'cordoba/alto-sinu', name: 'Córdoba Alto Sinú' },
    ]
  },
  { slug: 'central', name: 'Central', color: 'fuchsia' },
  { slug: 'sucre', name: 'Sucre', color: 'orange' },
];

const getRegionButtonColors = (color: string) => {
    switch (color) {
        case 'sky':
            return 'bg-sky-500 hover:bg-sky-500/90';
        case 'emerald':
            return 'bg-emerald-500 hover:bg-emerald-500/90';
        case 'amber':
            return 'bg-amber-500 hover:bg-amber-500/90';
        case 'rose':
            return 'bg-rose-500 hover:bg-rose-500/90';
        case 'indigo':
            return 'bg-indigo-500 hover:bg-indigo-500/90';
        case 'fuchsia':
            return 'bg-fuchsia-500 hover:bg-fuchsia-500/90';
        case 'orange':
            return 'bg-orange-500 hover:bg-orange-500/90';
        default:
            return 'bg-gray-500 hover:bg-gray-500/90';
    }
}

export default function InventoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isRegionActive = (region: typeof regions[number]) => {
    if (region.subRegions) {
      return pathname.startsWith(`/inventario/${region.slug}`);
    }
    return pathname === `/inventario/${region.slug}`;
  };

  return (
    <div className="w-full space-y-4">
      <Card>
          <CardHeader>
            <h1 className="text-3xl font-bold">Inventario de Equipos</h1>
             <div className="flex flex-wrap items-center gap-3 pt-4">
              {regions.map(region => 
                region.subRegions ? (
                  <DropdownMenu key={region.slug}>
                    <DropdownMenuTrigger asChild>
                      <Button 
                        className={cn(
                          "flex items-center gap-1 text-white transition-all duration-300 ease-in-out hover:-translate-y-1 hover:scale-105 hover:shadow-lg",
                          isRegionActive(region) ? 'shadow-md -translate-y-0.5 scale-105' : 'shadow-sm',
                          getRegionButtonColors(region.color)
                        )}
                        style={{ transformStyle: 'preserve-3d' }}
                      >
                        {region.name} <ChevronDown className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="bg-white">
                      {region.subRegions.map(sub => (
                        <DropdownMenuItem key={sub.slug} asChild>
                          <Link href={`/inventario/${sub.slug}`} className="cursor-pointer">
                            {sub.name}
                          </Link>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Button
                    key={region.slug}
                    asChild
                    className={cn(
                      "text-white transition-all duration-300 ease-in-out hover:-translate-y-1 hover:scale-105 hover:shadow-lg",
                      isRegionActive(region) ? 'shadow-md -translate-y-0.5 scale-105' : 'shadow-sm',
                      getRegionButtonColors(region.color)
                    )}
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <Link href={`/inventario/${region.slug}`}>
                      {region.name}
                    </Link>
                  </Button>
                )
              )}
            </div>
          </CardHeader>
      </Card>
      
      <div className="mt-6">
        {children}
      </div>
    </div>
  );
}
