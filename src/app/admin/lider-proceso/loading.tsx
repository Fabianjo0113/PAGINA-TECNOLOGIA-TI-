
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function LiderDeProcesoLoading() {
  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-8">
        <Skeleton className="h-9 w-1/3" />
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-7 w-48" />
        </CardHeader>
        <CardContent className="pt-6">
          <Skeleton className="h-5 w-2/3 mx-auto" />
        </CardContent>
      </Card>
    </div>
  );
}
