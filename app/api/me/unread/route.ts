import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/conversations";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);
  return Response.json({ unreadCount: await getUnreadCount(user.id) });
}
