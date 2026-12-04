import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { conversations, listings } from "@/db/schema";
import { jsonError, parseJsonBody } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getConversationSummaries } from "@/lib/conversations";
import { conversationInputSchema } from "@/lib/validation";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);
  return Response.json({ conversations: await getConversationSummaries(user.id) });
}

// Starts a conversation about a listing, or returns the one this buyer already has.
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const input = await parseJsonBody(request, conversationInputSchema);
  if (input instanceof Response) return input;

  const [listing] = await db.select().from(listings).where(eq(listings.id, input.listingId));
  if (!listing) return jsonError("Listing not found", 404);
  if (listing.sellerId === user.id) return jsonError("You can't message yourself about your own listing", 400);

  const columns = {
    id: conversations.id,
    listingId: conversations.listingId,
    buyerId: conversations.buyerId,
    sellerId: conversations.sellerId,
  };
  const [created] = await db
    .insert(conversations)
    .values({ listingId: listing.id, buyerId: user.id, sellerId: listing.sellerId })
    .onConflictDoNothing()
    .returning(columns);
  if (created) return Response.json({ conversation: created });

  const [existing] = await db
    .select(columns)
    .from(conversations)
    .where(and(eq(conversations.listingId, listing.id), eq(conversations.buyerId, user.id)));
  return Response.json({ conversation: existing });
}
