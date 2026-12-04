import { count, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { conversations, listings, savedListings } from "@/db/schema";
import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import type { MyStats } from "@/lib/types";
import { listingStatuses } from "@/lib/validation";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const [statusRows, [saves], [conversationCount]] = await Promise.all([
    db
      .select({ status: listings.status, count: count() })
      .from(listings)
      .where(eq(listings.sellerId, user.id))
      .groupBy(listings.status),
    db
      .select({ count: count() })
      .from(savedListings)
      .innerJoin(listings, eq(savedListings.listingId, listings.id))
      .where(eq(listings.sellerId, user.id)),
    db
      .select({ count: count() })
      .from(conversations)
      .where(or(eq(conversations.buyerId, user.id), eq(conversations.sellerId, user.id))),
  ]);

  // Every status appears, with 0 when the user has none, so the chart always has four bars.
  const stats: MyStats = {
    byStatus: listingStatuses.map((status) => ({
      status,
      count: statusRows.find((row) => row.status === status)?.count ?? 0,
    })),
    totalSaves: saves.count,
    totalConversations: conversationCount.count,
  };
  return Response.json(stats);
}
