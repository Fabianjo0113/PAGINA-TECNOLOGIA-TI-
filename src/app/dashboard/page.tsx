
"use client";

import { WelcomeCard } from "@/components/welcome-card";
import { QuickAccessCard } from "@/components/quick-access-card";
import { TeamMembersCard } from "@/components/team-members-card";
import { AdminCard } from "@/components/admin-card";
import { FinancialCard } from "@/components/financial-card";
import { PageHeader } from "@/components/page-header";
import { useAuth } from "@/hooks/use-auth";
import { PendingApprovalPage } from "@/components/pending-approval-page";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";


export default function DashboardPage() {
  const { userProfile, loading } = useAuth();
  
  if (loading) {
    return (
        <div className="flex h-screen items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  if (userProfile?.role === 'usuario') {
      return <PendingApprovalPage />;
  }

  return (
    <div className="w-full space-y-6">
        <PageHeader 
            title="Dashboard y Centro de Reportes"
            description="Accede a los módulos de gestión, reportes y configuración del portal."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AdminCard />
            <FinancialCard />
            <TeamMembersCard />
        </div>
    </div>
  );
}

