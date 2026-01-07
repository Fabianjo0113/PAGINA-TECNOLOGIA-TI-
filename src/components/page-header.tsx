
"use client";

import { useLanguage } from "@/context/language-context";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  className?: string;
  children?: React.ReactNode;
}

export function PageHeader({ title, description, className, children }: PageHeaderProps) {
  const { t } = useLanguage();
  return (
    <header className={cn("flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4", className)}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{t(title as any)}</h1>
        {description && <p className="text-muted-foreground max-w-2xl">{t(description as any)}</p>}
      </div>
      {children && <div className="flex items-center gap-2 w-full sm:w-auto">{children}</div>}
    </header>
  );
}
