
"use client";

import { QuickAccessCard } from "@/components/quick-access-card";
import { TeamMembersCard } from "@/components/team-members-card";
import { WelcomeCard } from "@/components/welcome-card";

export default function HomePage() {
  return (
    <div className="w-full space-y-8">
      <WelcomeCard />
      <QuickAccessCard />
      <TeamMembersCard />
    </div>
  );
}
