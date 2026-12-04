import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { jsonError, parseJsonBody } from "@/lib/api";
import { getCurrentUser, type Profile } from "@/lib/auth";
import type { MyProfile } from "@/lib/types";
import { profileUpdateSchema } from "@/lib/validation";

function toMyProfile(profile: Profile): MyProfile {
  return {
    id: profile.id,
    username: profile.username,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
    bio: profile.bio,
  };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);
  return Response.json({ profile: toMyProfile(user) });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const update = await parseJsonBody(request, profileUpdateSchema);
  if (update instanceof Response) return update;

  // Only accept avatars uploaded to the user's own folder in our avatars bucket.
  // `new URL` resolves "../" segments first, so they can't step out of the folder.
  const avatarFolder = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${user.id}/`;
  if (update.avatarUrl && !new URL(update.avatarUrl).href.startsWith(avatarFolder)) {
    return jsonError("avatarUrl: Upload the avatar to your own avatars folder", 400);
  }

  const [profile] = await db.update(profiles).set(update).where(eq(profiles.id, user.id)).returning();
  return Response.json({ profile: toMyProfile(profile) });
}
