
"use client";
import { WelcomeCard } from "@/components/welcome-card";
import { QuickAccessCard } from "@/components/quick-access-card";
import { TeamMembersCard } from "@/components/team-members-card";
import { AdminCard } from "@/components/admin-card";
import { FinancialCard } from "@/components/financial-card";
import { PageHeader } from "@/components/page-header";


export default function DashboardPage() {
  return (
    <div className="w-full space-y-6">
        <PageHeader 
            title="Portal de Gestión y Soporte TI"
            description="Tu centro de operaciones para la gestión de activos, solicitudes y soporte técnico."
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
                <WelcomeCard />
            </div>
            <div className="lg:col-span-1">
                 <QuickAccessCard />
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <FinancialCard />
            <AdminCard />
            <TeamMembersCard />
        </div>
    </div>
  );
}
