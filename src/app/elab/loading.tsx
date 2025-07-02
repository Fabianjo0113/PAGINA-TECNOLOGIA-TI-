import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";

export default function ElabStoreLoading() {
  return (
    <div className="w-full">
      <header className="mb-8 text-center">
        <Skeleton className="h-10 w-1/3 mx-auto" />
        <Skeleton className="h-6 w-1/2 mx-auto mt-3" />
        <Skeleton className="h-10 w-full max-w-md mx-auto mt-4" />
      </header>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="flex flex-col">
            <CardHeader className="p-0">
              <Skeleton className="aspect-video w-full rounded-t-lg" />
            </CardHeader>
            <CardContent className="p-4 flex-grow">
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-6 w-3/4 mt-2" />
              <Skeleton className="h-4 w-full mt-3" />
              <Skeleton className="h-4 w-full mt-1" />
              <Skeleton className="h-8 w-1/3 mt-4" />
            </CardContent>
            <CardFooter className="p-4 pt-0">
              <Skeleton className="h-10 w-full" />
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
