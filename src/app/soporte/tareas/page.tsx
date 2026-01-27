'use client';

import TaskBoard from '@/components/tasks/task-board';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';

export default function TareasPage() {
    return (
        <AppShell>
            <PageHeader
                title="Tablero de Tareas"
                description="Visualiza y gestiona todas las tareas, incidentes y requerimientos."
            />
            <div className="mt-6">
                <TaskBoard />
            </div>
        </AppShell>
    )
}
