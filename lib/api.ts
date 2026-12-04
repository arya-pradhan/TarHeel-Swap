import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { conversations, listings } from "@/db/schema";

export function jsonError(error: string, status: 400 | 401 | 403 | 404) {
  return Response.json({ error }, { status });
}

// e.g. "title: Title is required"
export function zodErrorMessage(error: z.ZodError) {
  const issue = error.issues[0];
  if (!issue) return "Invalid input";
  return issue.path.length ? `${issue.path.join(".")}: ${issue.message}` : issue.message;
}

// Returns the validated body, or a 400 response to return as-is.
export async function parseJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.infer<Schema> | Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be JSON", 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError(zodErrorMessage(parsed.error), 400);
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

// Returns the conversation if `userId` is the buyer or seller, or a 404/403 response to return as-is.
export async function getParticipantConversation(conversationId: string, userId: string) {
  if (!z.uuid().safeParse(conversationId).success) return jsonError("Conversation not found", 404);
  const [conversation] = await db.select().from(conversations).where(eq(conversations.id, conversationId));
  if (!conversation) return jsonError("Conversation not found", 404);
  if (conversation.buyerId !== userId && conversation.sellerId !== userId) {
    return jsonError("You're not part of this conversation", 403);
  }
  return conversation;
}
