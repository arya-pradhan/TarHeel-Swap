import { getParticipantConversation, jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getUnreadCount, markConversationRead } from "@/lib/conversations";

// Marks the other person's messages in this conversation as read; returns the user's remaining unread count.
export async function POST(_request: Request, { params }: RouteContext<"/api/conversations/[id]/read">) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const { id } = await params;
  const conversation = await getParticipantConversation(id, user.id);
  if (conversation instanceof Response) return conversation;

  await markConversationRead(id, user.id);
  return Response.json({ unreadCount: await getUnreadCount(user.id) });
}
