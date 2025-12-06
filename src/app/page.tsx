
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
  const router = useRouter();

  useEffect(() => {
    if (!loading && userProfile?.role === 'tecnico') {
        router.replace('/actas/consultar');
    }
  }, [userProfile, loading, router]);


  if (loading || userProfile?.role === 'tecnico') {
      return (
          <div className="flex h-screen items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="ml-2">Redirigiendo...</p>
          </div>
      );
  }
  
  if (userProfile?.role === 'usuario') {
    return <PendingApprovalPage />;
  }

  const isAdmin = userProfile?.role === 'admin';
  const isFinanciero = userProfile?.role === 'financiero';

  return (
    <div className="w-full space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
                <WelcomeCard />
            </div>
            <div className="lg:col-span-1">
                 <QuickAccessCard />
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {(isAdmin || isFinanciero) && <FinancialCard />}
            {isAdmin && <AdminCard />}
            <TeamMembersCard />
        </div>
    </div>
  );
}

