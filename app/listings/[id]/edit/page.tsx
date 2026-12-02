import { asc, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { ListingForm } from "@/components/listing-form";
import { db } from "@/db";
import { listingImages, listings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCategories, publicImageUrl } from "@/lib/listings";

export default async function EditListingPage({ params }: PageProps<"/listings/[id]/edit">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/listings/${id}/edit`);

  const [[listing], images, categories] = await Promise.all([
    db.select().from(listings).where(eq(listings.id, id)),
    db.select().from(listingImages).where(eq(listingImages.listingId, id)).orderBy(asc(listingImages.position)),
    getCategories(),
  ]);
  if (!listing || listing.sellerId !== user.id) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-6 text-2xl font-semibold">Edit listing</h1>
      <ListingForm
        userId={user.id}
        categories={categories}
        listing={{
          id: listing.id,
          title: listing.title,
          description: listing.description,
          priceCents: listing.priceCents,
          condition: listing.condition,
          categoryId: listing.categoryId,
          images: images.map((image) => ({
            id: image.id,
            url: publicImageUrl(image.storagePath),
            storagePath: image.storagePath,
            position: image.position,
          })),
        }}
      />
    </div>
  );
}
