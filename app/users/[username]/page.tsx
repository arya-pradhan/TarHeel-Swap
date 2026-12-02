import { notFound } from "next/navigation";

import { ListingGrid } from "@/components/listing-grid";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getPublicProfile } from "@/lib/listings";

export default async function UserPage({ params }: PageProps<"/users/[username]">) {
  const { username } = await params;
  const result = await getPublicProfile(username);
  if (!result) notFound();
  const { profile, listings } = result;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-6">
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          {profile.avatarUrl && <AvatarImage src={profile.avatarUrl} alt="" />}
          <AvatarFallback className="text-xl">{profile.displayName.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold break-words">{profile.displayName}</h1>
          <p className="text-muted-foreground">@{profile.username}</p>
          {profile.bio && <p className="mt-2 whitespace-pre-wrap break-words">{profile.bio}</p>}
        </div>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Listings</h2>
        {listings.length > 0 ? (
          <ListingGrid listings={listings} />
        ) : (
          <p className="text-muted-foreground">No available listings right now.</p>
        )}
      </section>
    </div>
  );
}
