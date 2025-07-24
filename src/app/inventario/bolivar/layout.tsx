
"use client";

import { usePathname, useRouter } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const bolivarSubRegions = [
  { slug: 'norte', name: 'Bolívar Norte' },
  { slug: 'centro', name: 'Bolívar Centro' },
  { slug: 'sur', name: 'Bolívar Sur' },
];

export default function BolivarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  
  const currentSubSlug = pathname.split('/').pop();

  const onTabChange = (slug: string) => {
    router.push(`/inventario/bolivar/${slug}`);
  };

  return (
    <div className="w-full space-y-4">
      <Tabs value={currentSubSlug} onValueChange={onTabChange} className="w-full">
        <TabsList>
          {bolivarSubRegions.map(region => (
            <TabsTrigger key={region.slug} value={region.slug}>
              {region.name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="mt-6">
        {children}
      </div>
    </div>
  );
}
