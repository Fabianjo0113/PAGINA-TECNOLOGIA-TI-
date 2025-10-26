"use client";

import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  className?: string;
}

export function PageHeader({ title, description, className }: PageHeaderProps) {
  return (
    <header className={cn("bg-[#003366] text-white p-4 rounded-lg shadow-md -mt-4", className)}>
      <h1 className="text-2xl font-bold">{title}</h1>
      {description && <p className="text-sm text-gray-300">{description}</p>}
    </header>
  );
}
