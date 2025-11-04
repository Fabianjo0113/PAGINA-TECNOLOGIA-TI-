
import { getUsers, type UserProfileData } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';
import { UsersTable } from '@/components/admin/users-table';

export default async function AdminUsersPage() {
    const users = await getUsers();

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Gestión de Usuarios"
                description="Visualiza y administra los usuarios registrados en el portal."
            />
            <UsersTable users={users} />
        </div>
    );
}
