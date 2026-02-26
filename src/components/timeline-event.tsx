"use client";

import React from 'react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useLanguage } from '@/context/language-context';
import {
    Trash2,
    Package,
    Wrench,
    User,
    PlusCircle,
    Pencil,
    ArrowLeftRight
} from 'lucide-react';

const getEventStyle = (eventType?: string, description?: string) => {
    const type = eventType?.toUpperCase() || "";
    const desc = description?.toUpperCase() || "";

    if (desc.includes("BAJA")) return { icon: <Trash2 />, color: 'text-red-600' };
    if (desc.includes("BODEGA")) return { icon: <Package />, color: 'text-gray-600' };
    if (desc.includes("MANTENIMIENTO")) return { icon: <Wrench />, color: 'text-orange-600' };
    if (desc.includes("REASIGNACIÓN") || desc.includes("CAMBIO DE DUEÑO")) return { icon: <User />, color: 'text-green-600' };
    if (type.includes("CREACIÓN") || type.includes("ALTA DE INVENTARIO")) return { icon: <PlusCircle />, color: 'text-blue-600' };
    if (type.includes("REUBICACIÓN") || type.includes("TRANSFERENCIA")) return { icon: <ArrowLeftRight />, color: 'text-purple-600' };

    return { icon: <Pencil />, color: 'text-gray-500' };
};

export const TimelineEvent = ({ evento, isLast }: { evento: any, isLast: boolean }) => {
    const { t } = useLanguage();
    const style = getEventStyle(evento.tipo_evento, evento.descripcion);
    const usuario = evento.usuario_cambio || evento.usuario_admin || 'Sistema';
    const tipoEventoKey = (evento.tipo_evento || '').toLowerCase().replace(/ /g, '_');
    const tipoEventoTraducido = t(tipoEventoKey as any, evento.tipo_evento);

    return (
        <div className="relative pl-8">
            {!isLast && <div className="absolute left-[7px] top-4 -bottom-4 w-0.5 bg-border"></div>}
            <div className="absolute left-0 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-background">
                 <div className={cn("flex h-4 w-4 items-center justify-center rounded-full", style.color.replace('text-', 'bg-') + '/20')}>
                    {React.cloneElement(style.icon, { className: cn("h-4 w-4 p-0.5", style.color) })}
                 </div>
            </div>
            <div className="pl-4">
                <div className="flex justify-between items-center">
                    <h4 className="text-sm font-bold text-foreground">{tipoEventoTraducido}</h4>
                    <p className="text-xs text-muted-foreground">{evento.fecha ? format(new Date(evento.fecha), 'dd MMM yyyy, HH:mm', { locale: es }) : 'Fecha no disponible'}</p>
                </div>
                 <p className="text-xs text-muted-foreground mt-1">Por: {usuario}</p>
                <p className="text-sm text-foreground mt-2">{evento.descripcion}</p>
            </div>
        </div>
    );
};
