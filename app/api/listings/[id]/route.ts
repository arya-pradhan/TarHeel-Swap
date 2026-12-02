import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { categories, listingImages, listings } from "@/db/schema";
import { getOwnedListing, jsonError, parseJsonBody } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getListingDetail } from "@/lib/listings";
import { createClient } from "@/lib/supabase/server";
import { listingUpdateSchema } from "@/lib/validation";

export async function GET(_request: Request, { params }: RouteContext<"/api/listings/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return jsonError("Listing not found", 404);

  const user = await getCurrentUser();
  const listing = await getListingDetail(id, user?.id ?? null);
  if (!listing) return jsonError("Listing not found", 404);
  return Response.json({ listing });
}

export async function PATCH(request: Request, { params }: RouteContext<"/api/listings/[id]">) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const { id } = await params;
  const owned = await getOwnedListing(id, user.id);
  if (owned instanceof Response) return owned;

  const update = await parseJsonBody(request, listingUpdateSchema);
  if (update instanceof Response) return update;

  if (update.categoryId !== undefined) {
    const [category] = await db.select().from(categories).where(eq(categories.id, update.categoryId));
    if (!category) return jsonError("Category not found", 400);
  }

  await db.update(listings).set(update).where(eq(listings.id, id));
  const listing = await getListingDetail(id, user.id);
  return Response.json({ listing });
}

export async function DELETE(_request: Request, { params }: RouteContext<"/api/listings/[id]">) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const { id } = await params;
  const owned = await getOwnedListing(id, user.id);
  if (owned instanceof Response) return owned;

  const images = await db
    .select({ storagePath: listingImages.storagePath })
    .from(listingImages)
    .where(eq(listingImages.listingId, id));
  await db.delete(listings).where(eq(listings.id, id));

  // Best effort: the rows are gone either way, so a storage failure only leaves orphaned files.
  if (images.length > 0) {
    const supabase = await createClient();
    await supabase.storage.from("listing-images").remove(images.map((image) => image.storagePath));
  }

  return Response.json({ success: true });
}
