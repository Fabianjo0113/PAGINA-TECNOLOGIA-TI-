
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


export default function LegacyDashboardPage() {
  const { userProfile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    router.replace('/');
  }, [router]);


  return (
      <div className="flex h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="ml-2">Redirigiendo al nuevo dashboard...</p>
      </div>
  );
}

    