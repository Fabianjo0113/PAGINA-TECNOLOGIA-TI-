
"use client";

import { usePathname, useRouter } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const cordobaSubRegions = [
  { slug: 'bajo-sinu', name: 'Córdoba Bajo Sinú' },
  { slug: 'alto-sinu', name: 'Córdoba Alto Sinú' },
];

export default function CordobaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  
  const currentSubSlug = pathname.split('/').pop();

  const onTabChange = (slug: string) => {
    router.push(`/inventario/cordoba/${slug}`);
  };

  return (
    <div className="w-full space-y-4">
      <Tabs value={currentSubSlug} onValueChange={onTabChange} className="w-full">
        <TabsList>
          {cordobaSubRegions.map(region => (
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
