import { Skeleton } from "@/components/ui/skeleton";

export default function DocsLoading() {
  return (
    <div className="w-full h-[calc(100vh-10rem)]">
      <Skeleton className="h-full w-full" />
    </div>
  );
}
