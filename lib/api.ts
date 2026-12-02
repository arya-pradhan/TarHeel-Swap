import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { listings } from "@/db/schema";

export function jsonError(error: string, status: 400 | 401 | 403 | 404) {
  return Response.json({ error }, { status });
}

// Returns the validated body, or a 400 response to return as-is.
export async function parseJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.infer<Schema> | Response> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 400);
  return parsed.data;
}

// Returns the listing if `userId` owns it, or a 404/403 response to return as-is.
export async function getOwnedListing(listingId: string, userId: string) {
  if (!z.uuid().safeParse(listingId).success) return jsonError("Listing not found", 404);
  const [listing] = await db.select().from(listings).where(eq(listings.id, listingId));
  if (!listing) return jsonError("Listing not found", 404);
  if (listing.sellerId !== userId) return jsonError("You don't own this listing", 403);
  return listing;
}
