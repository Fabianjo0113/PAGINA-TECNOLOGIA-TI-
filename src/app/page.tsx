"use client";

import { AuthGuard } from '@/components/auth-guard';
import { AppShell } from '@/components/app-shell';
import { WelcomeCard } from "@/components/welcome-card";
import { QuickAccessCard } from "@/components/quick-access-card";
import { TeamMembersCard } from "@/components/team-members-card";

function HomePageContent() {
    return (
        <div className="w-full space-y-8">
            <WelcomeCard />
            <QuickAccessCard />
            <TeamMembersCard />
        </div>
    )
}


export default function HomePage() {
  return (
    <AuthGuard>
        <AppShell>
            <HomePageContent />
        </AppShell>
    </AuthGuard>
  );
}
