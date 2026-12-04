import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { listings, savedListings } from "@/db/schema";
import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

type Context = RouteContext<"/api/listings/[id]/save">;

// POST saves and DELETE unsaves; both are idempotent and return the new count.
async function setSaved(context: Context, saved: boolean) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success) return jsonError("Listing not found", 404);
  const [listing] = await db.select({ id: listings.id }).from(listings).where(eq(listings.id, id));
  if (!listing) return jsonError("Listing not found", 404);

  if (saved) {
    await db.insert(savedListings).values({ userId: user.id, listingId: id }).onConflictDoNothing();
  } else {
    await db
      .delete(savedListings)
      .where(and(eq(savedListings.userId, user.id), eq(savedListings.listingId, id)));
  }

  const [{ saveCount }] = await db
    .select({ saveCount: count() })
    .from(savedListings)
    .where(eq(savedListings.listingId, id));
  return Response.json({ saved, saveCount });
}

export function POST(_request: Request, context: Context) {
  return setSaved(context, true);
}

export function DELETE(_request: Request, context: Context) {
  return setSaved(context, false);
}
