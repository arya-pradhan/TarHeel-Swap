"use client";

import { useState } from "react";

import { ListingGrid } from "@/components/listing-grid";
import { Button } from "@/components/ui/button";
import { fetchJson } from "@/lib/fetch-json";
import type { ListingSummary } from "@/lib/types";

type ListingsPage = { listings: ListingSummary[]; nextCursor: string | null };

export function ListingFeed({ firstPage, queryString }: { firstPage: ListingsPage; queryString: string }) {
  const [listings, setListings] = useState(firstPage.listings);
  const [nextCursor, setNextCursor] = useState(firstPage.nextCursor);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadMore() {
    if (!nextCursor) return;
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams(queryString);
      params.set("cursor", nextCursor);
      const page = await fetchJson<ListingsPage>(`/api/listings?${params}`);
      setListings((current) => [...current, ...page.listings]);
      setNextCursor(page.nextCursor);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load more listings");
    } finally {
      setIsLoading(false);
    }
  }

  if (listings.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <p className="font-medium">No listings found</p>
        <p className="mt-1 text-sm text-muted-foreground">Try a different search or clear the filters.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="w-full">
        <ListingGrid listings={listings} />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {nextCursor && (
        <Button variant="outline" onClick={loadMore} disabled={isLoading}>
          {isLoading ? "Loading…" : "Load more"}
        </Button>
      )}
    </div>
  );
}
