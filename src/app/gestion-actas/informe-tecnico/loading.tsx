
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function InformeTecnicoLoading() {
  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-center">
        <Skeleton className="h-9 w-1/3" />
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-7 w-1/2" />
          <Skeleton className="h-4 w-3/4 mt-2" />
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <Skeleton className="mx-auto h-12 w-12 rounded-full" />
            <Skeleton className="h-6 w-1/3 mx-auto mt-4" />
            <Skeleton className="h-4 w-1/2 mx-auto mt-2" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
