import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function ListingNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-2 px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold">Listing not found</h1>
      <p className="text-muted-foreground">It may have been deleted by the seller.</p>
      <Link href="/" className={buttonVariants({ className: "mt-4" })}>
        Browse listings
      </Link>
    </div>
  );
}
