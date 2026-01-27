'use client';

import TaskBoard from '@/components/tasks/task-board';
import { AppShell } from '@/components/app-shell';

export default function TareasPage() {
    return (
        <AppShell>
            <TaskBoard />
        </AppShell>
    )
}
