
import { getUsers } from '@/lib/actions/users';
import { AdminUsersPageClient } from '@/components/admin/users-page-client';
import { AppShell } from '@/components/app-shell';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
    const users = await getUsers();

    return (
        <AppShell>
            <AdminUsersPageClient initialUsers={users} />
        </AppShell>
    );
}
