
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function ActaPreviewLoading() {
  return (
    <div className="min-h-screen bg-background p-2 sm:p-4 md:p-8 flex justify-center">
      <Card className="w-full max-w-5xl shadow-2xl rounded-lg">
        <CardHeader className="bg-muted p-3 md:p-4 rounded-t-lg border-b">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <Skeleton className="h-[50px] w-[50px] rounded" />
              <Skeleton className="h-[50px] w-[50px] rounded" />
            </div>
            <div className="text-right">
              <Skeleton className="h-[34px] w-[100px] ml-auto" />
              <Skeleton className="h-4 w-24 mt-1 ml-auto" />
            </div>
          </div>
          <div className="mt-3 md:mt-4 text-center">
            <Skeleton className="h-4 w-1/3 mx-auto" />
            <Skeleton className="h-8 w-2/3 mx-auto mt-2" />
            <Skeleton className="h-5 w-1/4 mx-auto mt-2" /> 
          </div>
        </CardHeader>
        <CardContent className="p-3 md:p-6 space-y-4 md:space-y-6">
          {[...Array(6)].map((_, i) => (
            <section key={i} className="border p-3 md:p-4 rounded-md shadow-sm bg-white">
              <Skeleton className="h-6 w-1/4 mb-4" />
              <div className="space-y-3">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            </section>
          ))}
          <div className="text-center text-xs text-blue-700 font-semibold mt-4 md:mt-6">
            <Skeleton className="h-4 w-1/2 mx-auto" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
