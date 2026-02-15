"use client";
import * as React from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import MaintenanceItems from "@/components/actas/MaintenanceItems";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { findInventarioByIdentifier } from "@/lib/actions/inventory";

// Type for an item in the maintenance list, derived from MaintenanceItems props
type Item = React.ComponentProps<typeof MaintenanceItems> extends { items: (infer T)[] } ? T : never;

// Checklist items for the maintenance activities
const maintenanceActivities = [
    "Mantenimiento preventivo equipo de cómputo (Limpieza de partes internas y externas)",
    "Limpieza, ajustes, configuracion de dispositivos (impresoras, scanner)",
    "Limpieza lógica (homologación, archivos temporales, cache)",
    "Revisión/funcionamiento de aplicaciones y accesos",
    "Validar antivirus (consola, actualización)",
    "Actualizar y validar información en el inventario",
    "Verificación de dispositivos de telecomunicaciones (módems, conexiones)",
];

function ChecklistCard() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Actividades de Mantenimiento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {maintenanceActivities.map((activity, index) => (
                    <div key={index} className="flex items-center space-x-2">
                        <Checkbox id={`activity-${index}`} />
                        <Label htmlFor={`activity-${index}`} className="font-normal">
                            {activity}
                        </Label>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}

function MantenimientoPage() {
    const { toast } = useToast();
    const [items, setItems] = React.useState<Item[]>([]);

    async function lookupInventario(query: { placa?: string; serial?: string }): Promise<Partial<Item> | null> {
        const identifier = query.placa || query.serial;
        if (!identifier) {
            toast({ title: "Búsqueda vacía", description: "Por favor, ingresa una placa o serial.", variant: "destructive" });
            return null;
        }

        toast({ title: "Buscando...", description: `Buscando equipo con identificador: ${identifier}` });

        try {
            const result = await findInventarioByIdentifier(identifier);
            if (result) {
                toast({ title: "Equipo Encontrado", description: `Se cargaron los datos para ${result.nombreEquipo}.`, variant: "default" });
                return {
                    dispositivo: result.tipo,
                    marca: result.marca,
                    modelo: result.modelo,
                    serial: result.serial,
                    placa: result.placa,
                    usuarioActual: result.usuarioAsignado,
                    sedeActual: result.ubicacion,
                };
            } else {
                toast({ title: "No Encontrado", description: "No se encontró ningún equipo con esa placa o serial.", variant: "default" });
                return null;
            }
        } catch (error) {
            console.error(error);
            toast({ title: "Error en la búsqueda", description: "Ocurrió un problema al buscar en el inventario.", variant: "destructive" });
            return null;
        }
    }

    async function guardar() {
        const payload = {
            tipo: "MANTENIMIENTO",
            items,
            updatedAt: new Date().toISOString()
        };
        console.log("Guardando Acta de Mantenimiento:", payload);
        toast({ title: "Guardado (Simulado)", description: "La información se ha guardado en la consola." });
        // Aquí iría la llamada a la acción del servidor:
        // await saveMantenimientoActa(payload);
    }

    return (
        <div className="space-y-6">
            <PageHeader
                title="Nuevo Registro de Mantenimiento"
                description="Agrega los equipos a los que les realizaste mantenimiento y completa el checklist de actividades."
            />

            <MaintenanceItems
                items={items}
                onChange={setItems}
                onLookup={lookupInventario}
            />

            <ChecklistCard />

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                <Button variant="outline">Guardar Borrador</Button>
                <Button onClick={guardar}>Finalizar y Guardar</Button>
            </div>
        </div>
    );
}

export default function MantenimientoPageWrapper() {
    return (
        <AppShell>
            <MantenimientoPage />
        </AppShell>
    );
}
