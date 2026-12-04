import { db } from "@/db";
import { messages } from "@/db/schema";
import { getParticipantConversation, jsonError, parseJsonBody } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getMessages, toMessage } from "@/lib/conversations";
import { messageInputSchema } from "@/lib/validation";

export async function GET(_request: Request, { params }: RouteContext<"/api/conversations/[id]/messages">) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const { id } = await params;
  const conversation = await getParticipantConversation(id, user.id);
  if (conversation instanceof Response) return conversation;

  return Response.json({ messages: await getMessages(id) });
}

export async function POST(request: Request, { params }: RouteContext<"/api/conversations/[id]/messages">) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const { id } = await params;
  const conversation = await getParticipantConversation(id, user.id);
  if (conversation instanceof Response) return conversation;

  const input = await parseJsonBody(request, messageInputSchema);
  if (input instanceof Response) return input;

  const [message] = await db
    .insert(messages)
    .values({ conversationId: id, senderId: user.id, body: input.body })
    .returning();
  return Response.json({ message: toMessage(message) }, { status: 201 });
}
