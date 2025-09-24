
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function GestionRemisionesLoading() {
  return (
    <div className="w-full">
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-4 w-3/4" />
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="flex flex-col">
                <CardContent className="p-4 flex-grow space-y-3">
                    <div className="flex justify-between items-start">
                        <Skeleton className="h-6 w-24" />
                        <Skeleton className="h-6 w-20 rounded-full" />
                    </div>
                     <Skeleton className="h-5 w-3/4" />
                     <Skeleton className="h-5 w-1/2" />
                     <Skeleton className="h-5 w-2/3" />
                </CardContent>
                <div className="p-2 bg-gray-200">
                    <Skeleton className="h-8 w-full" />
                </div>
            </Card>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
