
import { Skeleton } from "@/components/ui/skeleton";

export default function DocumentoLoading() {
  return (
    <div className="w-full space-y-6 animate-pulse">
      <div className="space-y-2">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-5 w-1/2" />
      </div>
      <Skeleton className="h-[60vh] w-full" />
    </div>
  );
}
