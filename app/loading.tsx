import { ListingGridSkeleton } from "@/components/listing-grid-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
      <Skeleton className="h-8 w-full" />
      <ListingGridSkeleton />
    </div>
  );
}
