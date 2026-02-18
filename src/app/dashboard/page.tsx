
"use client";

import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";

function SimplifiedDashboard() {
  return (
    <AppShell>
        <div className="w-full space-y-6">
            <PageHeader title="Dashboard Simplificado" description="Panel de diagnóstico." />
            <Card>
                <CardContent className="pt-6">
                    <p>Esta es una vista simplificada para pruebas. Si puedes ver el menú lateral, el siguiente paso será restaurar el dashboard completo.</p>
                </CardContent>
            </Card>
        </div>
    </AppShell>
  );
}

export default function DashboardPage() {
    return <SimplifiedDashboard />;
}
