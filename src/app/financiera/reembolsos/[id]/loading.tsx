
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function ReembolsoDetailLoading() {
  return (
    <div className="w-full space-y-6 animate-pulse">
      <div className="flex justify-between items-center">
          <div className="space-y-2">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-4 w-80" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-28" />
          </div>
      </div>
      <Card><CardHeader><Skeleton className="h-6 w-48"/></CardHeader><CardContent className="grid grid-cols-3 gap-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></CardContent></Card>
      <Card><CardHeader><Skeleton className="h-6 w-40"/></CardHeader><CardContent><Skeleton className="h-32 w-full" /></CardContent></Card>
      <div className="grid grid-cols-2 gap-6"><Card><CardContent className="pt-6 space-y-4"><Skeleton className="h-8 w-full"/><Skeleton className="h-8 w-full"/></CardContent></Card><Card><CardContent className="pt-6 space-y-4"><Skeleton className="h-8 w-full"/><Skeleton className="h-8 w-full"/></CardContent></Card></div>
    </div>
  );
}
