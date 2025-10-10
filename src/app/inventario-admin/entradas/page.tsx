
"use client";

import { MovimientoInventarioForm } from "@/components/movimiento-inventario-form";
import { useToast } from "@/hooks/use-toast";

export default function EntradasPage() {
    const { toast } = useToast();

    const handleSubmit = async (data: any) => {
        console.log("Datos de Entrada:", data);
        toast({
            title: "Entrada Registrada",
            description: `Se registró la entrada de ${data.cantidad} unidad(es) de ${data.producto}.`
        });
    };
    
    return (
        <MovimientoInventarioForm
            tipoMovimiento="Entrada"
            onSubmit={handleSubmit}
        />
    );
}
