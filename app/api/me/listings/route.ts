import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getMyListings } from "@/lib/listings";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);
  return Response.json({ listings: await getMyListings(user.id) });
}
