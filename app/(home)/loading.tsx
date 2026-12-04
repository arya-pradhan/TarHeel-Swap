import { ListingGridSkeleton } from "@/components/listing-grid-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <>
      <section className="dark border-b border-white/10 bg-black">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pt-10 pb-8 sm:pt-16 sm:pb-10">
          <Skeleton className="h-24 w-full max-w-xl sm:h-40" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-8 w-full max-w-lg rounded-full" />
        </div>
      </section>
      <section className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
        <Skeleton className="h-8 w-48" />
        <ListingGridSkeleton />
      </section>
    </>
  );
}
