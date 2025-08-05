
"use client";

import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardHeader } from '@/components/ui/card';
import { regions } from '@/lib/regional-data';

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
                          region.color,
                          region.hoverColor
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
                      region.color,
                      region.hoverColor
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
