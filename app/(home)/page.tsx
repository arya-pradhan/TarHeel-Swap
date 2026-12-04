import { ListingFeed } from "@/components/listing-feed";
import { ListingFilters } from "@/components/listing-filters";
import { getCategories, searchListings } from "@/lib/listings";
import { parseListingsQuery } from "@/lib/validation";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const parsed = parseListingsQuery(await searchParams);
  // Bad filters in a hand-edited URL fall back to showing everything.
  const filters = parsed.success ? { ...parsed.data, cursor: undefined } : {};

  const [firstPage, categories] = await Promise.all([searchListings(filters), getCategories()]);

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const queryString = params.toString();

  return (
    // Keyed by the query so the filter inputs and loaded pages reset when the search changes.
    <div key={queryString} className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
      <ListingFilters categories={categories} filters={filters} />
      <ListingFeed firstPage={firstPage} queryString={queryString} />
    </div>
  );
}
