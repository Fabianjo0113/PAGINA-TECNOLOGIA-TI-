
"use client";

import { MovimientoInventarioForm } from "@/components/movimiento-inventario-form";
import { useToast } from "@/hooks/use-toast";

export default function SalidasPage() {
    const { toast } = useToast();

    const handleSubmit = async (data: any) => {
        console.log("Datos de Salida:", data);
        toast({
            title: "Salida Registrada",
            description: `Se registró la salida de ${data.cantidad} unidad(es) de ${data.producto}.`
        });
    };
    
    return (
        <MovimientoInventarioForm
            tipoMovimiento="Salida"
            onSubmit={handleSubmit}
        />
    );
}
