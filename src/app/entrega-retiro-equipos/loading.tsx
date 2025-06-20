
import { Skeleton } from "@/components/ui/skeleton";

export default function CreateEntregaRetiroLoading() {
  return (
    <div className="min-h-screen bg-background p-4 md:p-8 flex justify-center">
      <div className="w-full max-w-5xl space-y-6">
        {/* Header Skeleton */}
        <Skeleton className="h-20 w-full rounded-lg" />
        
        {/* Objective Skeleton */}
        <Skeleton className="h-16 w-full rounded-lg" />

        {/* Top Form Row Skeleton (No Caso, Fecha, Ubicacion, Tipo) */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-10 w-full rounded" />
          <Skeleton className="h-10 w-full rounded" />
          <Skeleton className="h-10 w-full rounded" />
          <Skeleton className="h-10 w-full rounded" />
        </div>

        {/* Datos Equipo Section Skeleton */}
        <Skeleton className="h-40 w-full rounded-lg" />

        {/* Equipos Table Skeleton */}
        <Skeleton className="h-60 w-full rounded-lg" />

        {/* Observaciones / Formateo Skeleton */}
        <Skeleton className="h-24 w-full rounded-lg" />
        
        {/* Software Instalado Skeleton */}
        <Skeleton className="h-32 w-full rounded-lg" />

        {/* Valor Total / Legal Text Skeleton */}
        <Skeleton className="h-28 w-full rounded-lg" />
        
        {/* Signatures Skeleton */}
        <Skeleton className="h-48 w-full rounded-lg" />

        {/* Footer Text Skeleton */}
        <Skeleton className="h-6 w-1/2 mx-auto rounded-lg" />

        {/* Submit Button Skeleton */}
        <Skeleton className="h-12 w-1/3 mx-auto rounded-lg" />
      </div>
    </div>
  );
}
