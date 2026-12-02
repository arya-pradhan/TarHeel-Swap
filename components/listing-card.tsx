import Image from "next/image";
import Link from "next/link";
import { ImageIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { conditionLabels, formatPrice, statusLabels } from "@/lib/format";
import type { ListingSummary } from "@/lib/types";

export function ListingCard({ listing }: { listing: ListingSummary }) {
  return (
    <Link href={`/listings/${listing.id}`} className="group flex flex-col gap-2">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
        {listing.coverImageUrl ? (
          <Image
            src={listing.coverImageUrl}
            alt={listing.title}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <ImageIcon className="size-10" aria-hidden />
            <span className="sr-only">No photo</span>
          </div>
        )}
        {listing.status !== "available" && (
          <Badge variant="secondary" className="absolute top-2 left-2">
            {statusLabels[listing.status]}
          </Badge>
        )}
      </div>
      <div>
        <p className="font-semibold">{formatPrice(listing.priceCents)}</p>
        <p className="line-clamp-1 text-sm">{listing.title}</p>
        <p className="text-xs text-muted-foreground">
          {listing.category.name} · {conditionLabels[listing.condition]}
        </p>
      </div>
    </Link>
  );
}
