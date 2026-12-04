import Link from "next/link";

import { formatPrice } from "@/lib/format";
import type { ListingSummary } from "@/lib/types";

// A scoreboard-style strip of the newest listings. The items are repeated so the loop has no gap;
// the second copy is hidden from screen readers. With reduced motion it becomes a plain scrollable row.
export function ListingTicker({ listings }: { listings: ListingSummary[] }) {
  const loop = Array.from({ length: Math.ceil(12 / listings.length) }, () => listings).flat();

  return (
    <div className="group overflow-hidden bg-carolina text-black motion-reduce:overflow-x-auto">
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] motion-reduce:animate-none">
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1 || undefined}>
            {loop.map((listing, index) => (
              <li key={`${listing.id}-${index}`} className="flex items-center">
                <Link
                  href={`/listings/${listing.id}`}
                  tabIndex={copy === 1 ? -1 : undefined}
                  className="flex items-baseline gap-2 px-5 py-3 whitespace-nowrap hover:underline"
                >
                  <span className="font-medium">{listing.title}</span>
                  <span className="font-extrabold tabular-nums font-stretch-expanded">
                    {formatPrice(listing.priceCents)}
                  </span>
                </Link>
                <span className="size-1.5 rotate-45 bg-black/70" aria-hidden />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
