import Image from "next/image";
import Link from "next/link";
import { ImageIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { conditionLabels, formatPrice, statusLabels } from "@/lib/format";
import type { ListingStatus, ListingSummary } from "@/lib/types";

type ListingCardContentProps = {
  title: string;
  priceLabel: string;
  imageUrl: string | null;
  categoryName: string;
  conditionLabel: string;
  status?: ListingStatus;
};

// The card without its link, so the listing form can show a live preview of it.
export function ListingCardContent({
  title,
  priceLabel,
  imageUrl,
  categoryName,
  conditionLabel,
  status = "available",
}: ListingCardContentProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={title}
            fill
            unoptimized={imageUrl.startsWith("blob:")}
            sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <ImageIcon className="size-10" aria-hidden />
            <span className="sr-only">No photo</span>
          </div>
        )}
        <span className="absolute bottom-2.5 left-2.5 rounded-md bg-black px-2 py-1 text-sm font-bold text-white tabular-nums ring-1 ring-white/15">
          {priceLabel}
        </span>
        {status !== "available" && (
          <Badge variant="secondary" className="absolute top-2.5 left-2.5">
            {statusLabels[status]}
          </Badge>
        )}
      </div>
      <div className="flex flex-col gap-0.5">
        <p className="line-clamp-1 font-medium underline-offset-4 decoration-carolina decoration-2 group-hover:underline">
          {title}
        </p>
        <p className="flex justify-between gap-2 text-sm text-muted-foreground">
          <span>{categoryName}</span>
          <span>{conditionLabel}</span>
        </p>
      </div>
    </div>
  );
}

export function ListingCard({ listing }: { listing: ListingSummary }) {
  return (
    <Link href={`/listings/${listing.id}`} className="group rounded-xl">
      <ListingCardContent
        title={listing.title}
        priceLabel={formatPrice(listing.priceCents)}
        imageUrl={listing.coverImageUrl}
        categoryName={listing.category.name}
        conditionLabel={conditionLabels[listing.condition]}
        status={listing.status}
      />
    </Link>
  );
}
