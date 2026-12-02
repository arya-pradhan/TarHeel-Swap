import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { listingImages } from "@/db/schema";
import { getOwnedListing, jsonError, parseJsonBody } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { publicImageUrl } from "@/lib/listings";
import { listingImageInputSchema, MAX_IMAGES_PER_LISTING } from "@/lib/validation";

export async function POST(request: Request, { params }: RouteContext<"/api/listings/[id]/images">) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const { id } = await params;
  const owned = await getOwnedListing(id, user.id);
  if (owned instanceof Response) return owned;

  const input = await parseJsonBody(request, listingImageInputSchema);
  if (input instanceof Response) return input;

  // Only files the owner uploaded into this listing's folder can be attached.
  const expectedPrefix = `${user.id}/${id}/`;
  if (!input.storagePath.startsWith(expectedPrefix) || input.storagePath.includes("..")) {
    return jsonError(`storagePath must start with ${expectedPrefix}`, 400);
  }

  const [{ imageCount }] = await db
    .select({ imageCount: count() })
    .from(listingImages)
    .where(eq(listingImages.listingId, id));
  if (imageCount >= MAX_IMAGES_PER_LISTING) {
    return jsonError(`A listing can have at most ${MAX_IMAGES_PER_LISTING} photos`, 400);
  }

  const [image] = await db
    .insert(listingImages)
    .values({ listingId: id, storagePath: input.storagePath, position: input.position })
    .returning();

  return Response.json(
    { image: { id: image.id, url: publicImageUrl(image.storagePath), position: image.position } },
    { status: 201 },
  );
}
