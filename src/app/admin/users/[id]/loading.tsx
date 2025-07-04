
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";

export default function UserProfileLoading() {
  return (
    <div className="w-full">
        <Skeleton className="h-10 w-64 mb-6" />
        <Card className="w-full max-w-3xl mx-auto">
            <CardHeader>
                <div className="flex items-start gap-6">
                    <Skeleton className="h-24 w-24 rounded-full" />
                    <div className="pt-2 space-y-3">
                       <Skeleton className="h-8 w-64" />
                       <Skeleton className="h-5 w-48" />
                       <Skeleton className="h-6 w-24 rounded-full" />
                    </div>
                </div>
            </CardHeader>
            <CardContent className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
                <div className="flex items-center gap-3">
                    <Skeleton className="h-6 w-6 rounded" />
                    <Skeleton className="h-5 w-40" />
                </div>
                 <div className="flex items-center gap-3">
                    <Skeleton className="h-6 w-6 rounded" />
                    <Skeleton className="h-5 w-32" />
                </div>
                 <div className="flex items-center gap-3">
                    <Skeleton className="h-6 w-6 rounded" />
                    <Skeleton className="h-5 w-48" />
                </div>
                 <div className="flex items-center gap-3">
                    <Skeleton className="h-6 w-6 rounded" />
                    <Skeleton className="h-5 w-56" />
                </div>
            </CardContent>
            <CardFooter className="pt-6">
                <Skeleton className="h-10 w-48" />
            </CardFooter>
        </Card>
    </div>
  )
}
