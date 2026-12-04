import "server-only";
import { and, asc, count, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { conversations, listings, messages, profiles } from "@/db/schema";
import { listingSummaryColumns, publicImageUrl } from "@/lib/listings";
import type { ConversationSummary, Message } from "@/lib/types";

export function toMessage(row: typeof messages.$inferSelect): Message {
  return {
    id: row.id,
    conversationId: row.conversationId,
    senderId: row.senderId,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getMessages(conversationId: string) {
  const rows = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt), asc(messages.id));
  return rows.map(toMessage);
}

// The user's conversations, most recent activity first. Pass `conversationId` to get just that one.
export async function getConversationSummaries(userId: string, conversationId?: string): Promise<ConversationSummary[]> {
  const otherUserId = sql`case when ${conversations.buyerId} = ${userId} then ${conversations.sellerId} else ${conversations.buyerId} end`;
  const rows = await db
    .select({
      id: conversations.id,
      createdAt: conversations.createdAt,
      listing: { id: listings.id, title: listings.title, coverPath: listingSummaryColumns.coverPath },
      otherUser: { username: profiles.username, displayName: profiles.displayName, avatarUrl: profiles.avatarUrl },
    })
    .from(conversations)
    .innerJoin(listings, eq(conversations.listingId, listings.id))
    .innerJoin(profiles, eq(profiles.id, otherUserId))
    .where(
      and(
        or(eq(conversations.buyerId, userId), eq(conversations.sellerId, userId)),
        conversationId ? eq(conversations.id, conversationId) : undefined,
      ),
    );
  if (rows.length === 0) return [];

  // Newest message per conversation, in one query.
  const lastMessageRows = await db
    .selectDistinctOn([messages.conversationId])
    .from(messages)
    .where(inArray(messages.conversationId, rows.map((row) => row.id)))
    .orderBy(messages.conversationId, desc(messages.createdAt));
  const lastMessageByConversation = new Map(lastMessageRows.map((row) => [row.conversationId, toMessage(row)]));

  const unreadRows = await db
    .select({ conversationId: messages.conversationId, count: count() })
    .from(messages)
    .where(and(inArray(messages.conversationId, rows.map((row) => row.id)), unreadFor(userId)))
    .groupBy(messages.conversationId);
  const unreadByConversation = new Map(unreadRows.map((row) => [row.conversationId, row.count]));

  const activityAt = (row: (typeof rows)[number]) =>
    lastMessageByConversation.get(row.id)?.createdAt ?? row.createdAt.toISOString();

  return rows
    .sort((a, b) => activityAt(b).localeCompare(activityAt(a)))
    .map((row) => ({
      id: row.id,
      listing: {
        id: row.listing.id,
        title: row.listing.title,
        coverImageUrl: row.listing.coverPath ? publicImageUrl(row.listing.coverPath) : null,
      },
      otherUser: row.otherUser,
      lastMessage: lastMessageByConversation.get(row.id) ?? null,
      unreadCount: unreadByConversation.get(row.id) ?? 0,
    }));
}

// Messages someone else sent that this user hasn't opened yet.
function unreadFor(userId: string) {
  return and(ne(messages.senderId, userId), isNull(messages.readAt));
}

// Unread messages across all of the user's conversations.
export async function getUnreadCount(userId: string) {
  const [row] = await db
    .select({ count: count() })
    .from(messages)
    .innerJoin(conversations, eq(messages.conversationId, conversations.id))
    .where(and(or(eq(conversations.buyerId, userId), eq(conversations.sellerId, userId)), unreadFor(userId)));
  return row.count;
}

// Call only after checking the user is in the conversation.
export async function markConversationRead(conversationId: string, userId: string) {
  await db
    .update(messages)
    .set({ readAt: new Date() })
    .where(and(eq(messages.conversationId, conversationId), unreadFor(userId)));
}
