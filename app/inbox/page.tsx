import Link from "next/link";
import { redirect } from "next/navigation";

import { ListingThumbnail } from "@/components/listing-thumbnail";
import { LocalTime } from "@/components/local-time";
import { getCurrentUser } from "@/lib/auth";
import { getConversationSummaries } from "@/lib/conversations";

export default async function InboxPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/inbox");
  const conversations = await getConversationSummaries(user.id);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
      <h1 className="text-2xl font-semibold">Inbox</h1>
      {conversations.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">No conversations yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Message a seller from any listing to start one.</p>
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {conversations.map((conversation) => (
            <li key={conversation.id}>
              <Link href={`/inbox/${conversation.id}`} className="flex items-center gap-3 p-3 hover:bg-muted">
                <ListingThumbnail url={conversation.listing.coverImageUrl} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-medium">{conversation.otherUser.displayName}</p>
                    {conversation.lastMessage && (
                      <LocalTime
                        iso={conversation.lastMessage.createdAt}
                        className="shrink-0 text-xs text-muted-foreground"
                      />
                    )}
                  </div>
                  <p className="truncate text-sm text-muted-foreground">{conversation.listing.title}</p>
                  <p className="truncate text-sm">
                    {conversation.lastMessage
                      ? `${conversation.lastMessage.senderId === user.id ? "You: " : ""}${conversation.lastMessage.body}`
                      : "No messages yet"}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
