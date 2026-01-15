
"use client";

import { AppShell } from "@/components/app-shell";

export default function PresentationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
      <AppShell>
        <div className="w-full">
            {children}
        </div>
      </AppShell>
  );
}
