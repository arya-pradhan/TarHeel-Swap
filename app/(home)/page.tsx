import { ListingFeed } from "@/components/listing-feed";
import { ListingFilters } from "@/components/listing-filters";
import { ListingTicker } from "@/components/listing-ticker";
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
  // Unfiltered, the first page is simply the newest listings, which is what the ticker shows.
  const showTicker = !queryString && firstPage.listings.length >= 3;

  return (
    <>
      {/* `dark` gives the shadcn inputs inside their dark-theme colors on the black band. */}
      <section className="dark border-b border-white/10 bg-black text-foreground">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pt-10 pb-8 sm:pt-16 sm:pb-10">
          <div className="flex flex-col gap-4">
            <h1 className="text-5xl leading-[0.9] font-extrabold tracking-tight font-stretch-expanded sm:text-7xl lg:text-8xl">
              <span className="block motion-safe:animate-rise">Find it</span>
              <span className="block text-white/55 motion-safe:animate-rise motion-safe:[animation-delay:120ms]">
                on campus.
              </span>
            </h1>
            <p className="max-w-md text-base text-white/60 motion-safe:animate-rise motion-safe:[animation-delay:240ms] sm:text-lg">
              Textbooks, furniture, tickets and more, sold by UNC students near you.
            </p>
          </div>
          {/* Keyed so the inputs reset to the URL's filters after each search. */}
          <ListingFilters key={`filters-${queryString}`} categories={categories} filters={filters} />
        </div>
      </section>

      {showTicker && <ListingTicker listings={firstPage.listings} />}

      <section className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
        <h2 className="text-2xl font-extrabold tracking-tight font-stretch-expanded">
          {queryString ? "Results" : "Latest listings"}
        </h2>
        <ListingFeed key={`feed-${queryString}`} firstPage={firstPage} queryString={queryString} />
      </section>
    </>
  );
}
