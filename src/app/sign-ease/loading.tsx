
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";

export default function SignEaseLoading() {
  return (
    <div className="min-h-screen w-full bg-background flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-2xl shadow-2xl">
        <CardHeader className="text-center space-y-2">
          <Skeleton className="h-8 w-1/3 mx-auto" />
          <Skeleton className="h-4 w-2/3 mx-auto" />
        </CardHeader>
        <CardContent>
          <Skeleton className="w-full aspect-[2/1] rounded-lg" />
        </CardContent>
        <CardFooter className="flex justify-center gap-3">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-36" />
        </CardFooter>
      </Card>
    </div>
  );
}
