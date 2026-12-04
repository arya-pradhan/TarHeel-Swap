import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getSavedListings } from "@/lib/listings";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);
  return Response.json({ listings: await getSavedListings(user.id) });
}
