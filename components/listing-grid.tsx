import { ListingCard } from "@/components/listing-card";
import type { ListingSummary } from "@/lib/types";

export function ListingGrid({ listings }: { listings: ListingSummary[] }) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {listings.map((listing) => (
        <ListingCard key={listing.id} listing={listing} />
      ))}
    </div>
  );
}
