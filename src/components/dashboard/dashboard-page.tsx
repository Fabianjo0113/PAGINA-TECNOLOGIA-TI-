"use client";

import { WelcomeCard } from '../welcome-card';
import { QuickAccessCard } from '../quick-access-card';
import { TeamMembersCard } from '../team-members-card';
import { AiFeaturesCard } from '../ai-features-card';
import { FinancialCard } from '../financial-card';
import { AdminCard } from '../admin-card';
import { useAuth } from '@/hooks/use-auth';
import DashboardLoading from './loading';

export default function DashboardPageComponent() {
    const { userProfile, loading, userPermissions } = useAuth();

    if (loading || !userProfile) {
        return <DashboardLoading />;
    }
  
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <WelcomeCard />
                </div>
                <QuickAccessCard />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {userPermissions.has('view:admin') && <AdminCard />}
                {userPermissions.has('view:financiero') && <FinancialCard />}
                <TeamMembersCard />
                <AiFeaturesCard />
            </div>
        </div>
    );
}
