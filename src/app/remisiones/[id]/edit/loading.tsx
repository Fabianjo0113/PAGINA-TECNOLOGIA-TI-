import { Skeleton } from "@/components/ui/skeleton";

export default function EditRemisionLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48 mb-6" />
      <div className="space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
      <div className="flex justify-end">
        <Skeleton className="h-12 w-36" />
      </div>
    </div>
  );
}
