import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ListingGallery } from "@/components/listing-gallery";
import { MessageSellerButton } from "@/components/message-seller-button";
import { OwnerActions } from "@/components/owner-actions";
import { SaveButton } from "@/components/save-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth";
import { conditionLabels, formatPrice, statusLabels } from "@/lib/format";
import { getListingDetail } from "@/lib/listings";

export default async function ListingPage({ params }: PageProps<"/listings/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const user = await getCurrentUser();
  const listing = await getListingDetail(id, user?.id ?? null);
  if (!listing) notFound();

  const isOwner = user?.id === listing.seller.id;

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 md:grid-cols-2">
      <ListingGallery images={listing.images} title={listing.title} />

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{listing.category.name}</Badge>
            <Badge variant="outline">{conditionLabels[listing.condition]}</Badge>
            {listing.status !== "available" && <Badge variant="secondary">{statusLabels[listing.status]}</Badge>}
          </div>
          <h1 className="text-2xl font-semibold break-words">{listing.title}</h1>
          <p className="text-2xl font-bold">{formatPrice(listing.priceCents)}</p>
          <p className="text-sm text-muted-foreground">
            Listed {new Date(listing.createdAt).toLocaleDateString("en-US", { dateStyle: "medium" })}
            {isOwner && ` · ${listing.saveCount} ${listing.saveCount === 1 ? "save" : "saves"}`}
          </p>
        </div>

        {isOwner ? (
          <OwnerActions listingId={listing.id} status={listing.status} />
        ) : (
          <div className="flex flex-wrap items-start gap-2">
            <MessageSellerButton listingId={listing.id} isLoggedIn={!!user} />
            <SaveButton
              listingId={listing.id}
              initialSaved={listing.savedByMe}
              initialSaveCount={listing.saveCount}
              isLoggedIn={!!user}
            />
          </div>
        )}

        <p className="whitespace-pre-wrap break-words">{listing.description}</p>

        <Link
          href={`/users/${listing.seller.username}`}
          className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted"
        >
          <Avatar size="lg">
            {listing.seller.avatarUrl && <AvatarImage src={listing.seller.avatarUrl} alt="" />}
            <AvatarFallback>{listing.seller.displayName.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">{listing.seller.displayName}</p>
            <p className="text-sm text-muted-foreground">@{listing.seller.username}</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
