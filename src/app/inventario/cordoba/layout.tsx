
"use client";

import { usePathname } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Link from 'next/link';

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
  const currentSubSlug = pathname.split('/').pop();

  return (
    <div className="w-full space-y-4">
      {/* This layout is now simpler as the navigation is handled by dropdowns in the parent layout */}
      <div className="mt-6">
        {children}
      </div>
    </div>
  );
}
