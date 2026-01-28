
"use client";

import { CreateTaskForm } from '@/components/tasks/create-task-form';
import { MyTasksList } from '@/components/tasks/my-tasks-list';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

function CentroAyudaPageComponent() {
  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Centro de Ayuda de TI"
        description="Aquí puedes crear nuevas solicitudes de soporte y ver el estado de tus tickets existentes."
      />
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-1">
            <CreateTaskForm />
        </div>
        <div className="lg:col-span-2">
            <MyTasksList />
        </div>
      </div>
    </div>
  );
}

export default function CentroAyudaPage() {
    return (
        <AppShell>
            <CentroAyudaPageComponent />
        </AppShell>
    );
}
