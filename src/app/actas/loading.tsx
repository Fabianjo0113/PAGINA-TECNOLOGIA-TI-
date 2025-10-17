
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

export default function ActasListLoading() {
  return (
    <div className="w-full space-y-6">
       <header
        className="relative w-full h-52 bg-gray-100 dark:bg-gray-800/50 rounded-lg overflow-hidden flex flex-col justify-center items-center"
      >
        <Skeleton className="h-10 w-2/5" />
        <Skeleton className="h-6 w-3/5 mt-3" />
        <div className="absolute bottom-4 right-4 z-10">
            <Skeleton className="h-10 w-36" />
        </div>
      </header>

      <Card>
          <CardHeader>
               <Skeleton className="h-7 w-1/4" />
          </CardHeader>
          <CardContent>
             <div className="p-8 text-center text-muted-foreground flex items-center justify-center h-64">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Cargando actas...
            </div>
          </CardContent>
      </Card>
    </div>
  );
}
