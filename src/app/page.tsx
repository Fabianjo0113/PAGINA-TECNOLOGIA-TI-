"use client";

import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/app-shell';
import DashboardPage from './dashboard/page';

export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        Cargando...
      </div>
    );
  }

  // AuthGuard logic is now implicitly handled by the layout.
  // If we reach here, the user is authenticated.
  return (
    <AppShell>
      <DashboardPage />
    </AppShell>
  );
}
