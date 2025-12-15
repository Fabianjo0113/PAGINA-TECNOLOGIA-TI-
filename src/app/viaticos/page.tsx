
"use client";

import React, { useEffect, useState, useCallback, Suspense } from 'react';
import { getViaticos, exportCsv } from '@/lib/actions';
import type { ViaticosData } from '@/lib/schema';
import { PageHeader } from '@/components/page-header';
import ViaticosDashboardLoading from './loading';
import { WidgetsBoard } from '@/components/viaticos/WidgetsBoard';
import { DashboardTable } from '@/components/viaticos/DashboardTable';
import { saveAs } from 'file-saver';
import { format } from 'date-fns';
import { ReportBuilder } from '@/components/viaticos/ReportBuilder';

function ViaticosPageContent() {
    const [rows, setRows] = useState<(ViaticosData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ estado: '', regional: '', q: '' });
    const [showReport, setShowReport] = useState(false);

    const loadViaticos = useCallback(async () => {
        setLoading(true);
        const allViaticos = await getViaticos(); 
        setRows(allViaticos);
        setLoading(false);
    }, []);
    
    useEffect(() => {
        loadViaticos();
    }, [loadViaticos]);

    const handleExportCsv = async () => {
        const csv = await exportCsv(filters);
        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        saveAs(blob, `reporte_viaticos_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    };

    if (loading) {
        return <ViaticosDashboardLoading />;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Dashboard y Reportes de Viáticos"
                description="Analiza y gestiona todas las solicitudes de viáticos de la organización."
            />
            <WidgetsBoard rows={rows} />
            <DashboardTable 
                rows={rows} 
                onFilterChange={setFilters} 
                onExportCsv={handleExportCsv}
                onOpenReport={() => setShowReport(true)}
            />
            {showReport && <ReportBuilder rows={rows} onClose={() => setShowReport(false)} />}
        </div>
    );
}

export default function ViaticosPage() {
    return (
        <Suspense fallback={<ViaticosDashboardLoading />}>
            <ViaticosPageContent />
        </Suspense>
    );
}
