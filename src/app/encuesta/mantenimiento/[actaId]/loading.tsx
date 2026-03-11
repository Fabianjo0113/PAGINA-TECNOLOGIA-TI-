
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";

export default function EncuestaLoading() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-full mt-2" />
           <div className="pt-4 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </CardHeader>
        <CardContent className="space-y-8">
            <div className="space-y-3">
                <Skeleton className="h-5 w-3/5" />
                <div className="flex gap-4">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-6 w-16" />
                </div>
            </div>
             <div className="space-y-3">
                <Skeleton className="h-5 w-3/5" />
                <div className="flex gap-4">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-6 w-16" />
                </div>
            </div>
             <div className="space-y-3">
                <Skeleton className="h-5 w-2/5" />
                <Skeleton className="h-8 w-40" />
            </div>
             <div className="space-y-3">
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-20 w-full" />
            </div>
        </CardContent>
        <CardFooter>
          <Skeleton className="h-12 w-full" />
        </CardFooter>
      </Card>
    </div>
  );
}
