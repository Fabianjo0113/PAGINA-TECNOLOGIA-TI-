"use client";

import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  className?: string;
  children?: React.ReactNode;
}

export function PageHeader({ title, description, className, children }: PageHeaderProps) {
  return (
    <header className={cn("bg-primary text-primary-foreground rounded-lg p-4 shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4", className)}>
      <div className="space-y-1">
        <h1 className="text-lg font-bold tracking-tight">{title}</h1>
        {description && <p className="text-xs opacity-90 max-w-2xl">{description}</p>}
      </div>
      {children && <div className="flex items-center gap-2 w-full sm:w-auto">{children}</div>}
    </header>
  );
}
