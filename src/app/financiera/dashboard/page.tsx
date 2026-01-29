
'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { getViaticos, exportCsv, calculateTotalViatico } from '@/lib/actions/viaticos';
import type { ViaticosData } from '@/lib/schema';
import { WidgetsBoard } from '@/components/viaticos/WidgetsBoard';
import { DashboardTable } from '@/components/viaticos/DashboardTable';
import { ReportBuilder } from '@/components/viaticos/ReportBuilder';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/app-shell';

function ViaticosDashboardPageComponent(){
  const [rows, setRows] = useState<(ViaticosData & { id: string })[]>([]);
  const [filters, setFilters] = useState({estado:'', regional:'', q:''});
  const [openReport, setOpenReport] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user, userProfile } = useAuth();

  const fetchViaticos = useCallback(async () => {
    if (!user || !userProfile) return;
    setLoading(true);
    const data = await getViaticos({
        userId: user.uid,
        userRoles: Array.isArray(userProfile.role) ? userProfile.role : [userProfile.role || 'usuario'],
        userName: userProfile.displayName || ''
    });
    setRows(data);
    setLoading(false);
  }, [user, userProfile]);

  useEffect(() => {
    if(user && userProfile) {
        fetchViaticos();
    }
  }, [user, userProfile, fetchViaticos]);

  const handleExport = async ()=>{
    toast({ title: "Exportando...", description: "Generando archivo CSV." });
    const csv = await exportCsv(filters);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reporte_viaticos.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
        <PageHeader 
            title="Dashboard de Viáticos"
            description="Analiza y gestiona todas las solicitudes de viáticos desde un solo lugar."
        />
        <WidgetsBoard rows={rows} />
        <DashboardTable rows={rows} onFilterChange={setFilters} onExportCsv={handleExport} onOpenReport={()=>setOpenReport(true)} />
        {openReport && <ReportBuilder rows={rows} onClose={()=>setOpenReport(false)} />}
    </div>
  );
}

export default function ViaticosPage() {
  return (
    <AppShell>
      <ViaticosDashboardPageComponent />
    </AppShell>
  );
}
