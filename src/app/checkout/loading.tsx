import { Skeleton } from "@/components/ui/skeleton";

export default function CheckoutLoading() {
  return (
    <div className="w-full">
        <Skeleton className="h-9 w-36 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
            <div className="lg:order-2 space-y-4">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-80 w-full" />
            </div>
            <div className="lg:order-1 space-y-4">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-96 w-full" />
                <Skeleton className="h-64 w-full" />
                <Skeleton className="h-12 w-full" />
            </div>
        </div>
    </div>
  );
}
