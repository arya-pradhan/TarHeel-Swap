import { Skeleton } from "@/components/ui/skeleton";

export function ListingGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="aspect-square rounded-lg" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ))}
    </div>
  );
}
