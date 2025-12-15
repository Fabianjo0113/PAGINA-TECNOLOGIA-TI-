
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function ViaticosReportesLoading() {
  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-center mb-2">
        <Skeleton className="h-9 w-1/3" />
        <Skeleton className="h-5 w-1/4" />
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b">
            <Skeleton className="h-10 w-full" />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                {[...Array(6)].map((_, i) => (
                  <TableHead key={i}><Skeleton className="h-5 w-24" /></TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(10)].map((_, i) => (
                <TableRow key={i}>
                  {[...Array(6)].map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
           <div className="flex items-center justify-between p-4 border-t">
              <Skeleton className="h-5 w-1/4" />
              <div className="flex gap-2">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-8 w-20" />
              </div>
           </div>
        </CardContent>
      </Card>
    </div>
  );
}
