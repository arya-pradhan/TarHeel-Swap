import { jsonError } from "@/lib/api";
import { getPublicProfile } from "@/lib/listings";

export async function GET(_request: Request, { params }: RouteContext<"/api/users/[username]">) {
  const { username } = await params;
  const result = await getPublicProfile(username);
  if (!result) return jsonError("User not found", 404);
  return Response.json(result);
}
