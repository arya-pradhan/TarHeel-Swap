import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";

export type Profile = typeof profiles.$inferSelect;

// Returns the logged-in user's profile, creating it on first login. Cached per request.
export const getCurrentUser = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [existing] = await db.select().from(profiles).where(eq(profiles.id, user.id));
  if (existing) return existing;

  const emailPrefix = (user.email ?? "").split("@")[0];
  const baseUsername = emailPrefix.toLowerCase().replace(/[^a-z0-9_]/g, "") || "user";

  for (let attempt = 1; ; attempt++) {
    const username = attempt === 1 ? baseUsername : `${baseUsername}${attempt}`;
    // Conflicts on either id or username are ignored; we then check which one happened.
    const [created] = await db
      .insert(profiles)
      .values({ id: user.id, username, displayName: emailPrefix || username })
      .onConflictDoNothing()
      .returning();
    if (created) return created;

    // Another request may have created this user's profile at the same time.
    const [createdElsewhere] = await db.select().from(profiles).where(eq(profiles.id, user.id));
    if (createdElsewhere) return createdElsewhere;
  }
});
