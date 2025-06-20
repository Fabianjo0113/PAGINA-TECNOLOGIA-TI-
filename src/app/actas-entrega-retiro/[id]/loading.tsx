
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function ActaEntregaRetiroPreviewLoading() {
  // This can be a more detailed skeleton matching the EntregaRetiroForm structure
  return (
    <div className="min-h-screen bg-gray-50 p-2 sm:p-4 md:p-8 flex justify-center">
      <Card className="w-full max-w-5xl shadow-2xl rounded-lg">
        <CardHeader className="bg-blue-600 p-3 rounded-t-lg">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Skeleton className="h-[40px] w-[40px] rounded-sm bg-gray-300" />
              <Skeleton className="h-[40px] w-[40px] rounded-sm bg-gray-300" />
            </div>
            <Skeleton className="h-[30px] w-[120px] bg-gray-300" />
          </div>
          <Skeleton className="h-8 w-2/3 mx-auto mt-2 bg-gray-300" />
        </CardHeader>
        <CardContent className="p-3 md:p-4 space-y-3">
          <Skeleton className="h-16 w-full" /> {/* Objetivo */}
          <Skeleton className="h-12 w-full" /> {/* Top row inputs */}
          <Skeleton className="h-40 w-full" /> {/* Datos Equipo */}
          <Skeleton className="h-60 w-full" /> {/* Equipos Table */}
          <Skeleton className="h-24 w-full" /> {/* Observaciones / Formateo */}
          <Skeleton className="h-32 w-full" /> {/* Software Instalado */}
          <Skeleton className="h-28 w-full" /> {/* Valor Total / Legal Text */}
          <Skeleton className="h-48 w-full" /> {/* Signatures */}
          <div className="text-center text-xs text-blue-700 font-semibold mt-3">
            <Skeleton className="h-4 w-1/2 mx-auto" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
