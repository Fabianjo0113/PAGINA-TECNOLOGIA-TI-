
import { Skeleton } from "@/components/ui/skeleton";

export default function MantenimientoLoading() {
  return (
    <div className="min-h-screen bg-background p-4 md:p-8 flex justify-center">
      <div className="w-full max-w-5xl space-y-6">
        <Skeleton className="h-12 w-1/4 mb-6 rounded-lg" /> 
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
        <Skeleton className="h-[500px] w-full rounded-lg" />
        <Skeleton className="h-12 w-1/3 mx-auto rounded-lg" />
      </div>
    </div>
  );
}
