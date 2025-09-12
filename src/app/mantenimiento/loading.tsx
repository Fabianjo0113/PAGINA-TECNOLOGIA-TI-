
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function MantenimientoLoading() {
  return (
    <div className="w-full space-y-6">
        <Skeleton className="h-9 w-1/3" />
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-3/4 mt-2" />
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-48" />
                </div>
            </CardContent>
        </Card>
        <div className="text-center py-12">
            <Skeleton className="h-16 w-16 mx-auto rounded-full mb-4" />
            <Skeleton className="h-5 w-1/3 mx-auto" />
        </div>
    </div>
  );
}
