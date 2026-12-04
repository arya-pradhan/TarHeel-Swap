import Link from "next/link";
import { redirect } from "next/navigation";

import { ListingGrid } from "@/components/listing-grid";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { getSavedListings } from "@/lib/listings";

export default async function SavedPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/saved");
  const listings = await getSavedListings(user.id);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
      <h1 className="text-2xl font-semibold">Saved</h1>
      {listings.length > 0 ? (
        <ListingGrid listings={listings} />
      ) : (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">No saved listings yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Tap the heart on a listing to keep track of it here.</p>
          <Link href="/" className={buttonVariants({ variant: "outline", className: "mt-4" })}>
            Browse listings
          </Link>
        </div>
      )}
    </div>
  );
}
