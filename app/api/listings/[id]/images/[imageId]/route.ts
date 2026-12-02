import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { listingImages } from "@/db/schema";
import { getOwnedListing, jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

// Deletes the row only. The client removes the file, because it may re-attach the same file
// at a new position when the cover photo changes.
export async function DELETE(
  _request: Request,
  { params }: RouteContext<"/api/listings/[id]/images/[imageId]">,
) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const { id, imageId } = await params;
  const owned = await getOwnedListing(id, user.id);
  if (owned instanceof Response) return owned;
  if (!z.uuid().safeParse(imageId).success) return jsonError("Image not found", 404);

  const [deleted] = await db
    .delete(listingImages)
    .where(and(eq(listingImages.id, imageId), eq(listingImages.listingId, id)))
    .returning({ id: listingImages.id });
  if (!deleted) return jsonError("Image not found", 404);

  return Response.json({ success: true });
}
