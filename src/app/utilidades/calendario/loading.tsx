import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function CalendarioLoading() {
  return (
    <div className="w-full space-y-6 animate-pulse">
        <header className="space-y-2">
            <Skeleton className="h-9 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
        </header>
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <Skeleton className="h-8 w-40" />
                        <div className="flex items-center gap-2">
                            <Skeleton className="h-10 w-10" />
                            <Skeleton className="h-10 w-24" />
                            <Skeleton className="h-10 w-10" />
                        </div>
                    </CardHeader>
                    <CardContent className="flex justify-center">
                        <Skeleton className="h-[300px] w-[350px]" />
                    </CardContent>
                </Card>
            </div>
            <div className="lg:col-span-1">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-3/4" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                    </CardContent>
                </Card>
            </div>
         </div>
    </div>
  );
}
