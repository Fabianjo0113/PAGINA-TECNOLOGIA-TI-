
"use client";

import { usePathname } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Link from 'next/link';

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
