import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { ChatView } from "@/components/chat-view";
import { ListingThumbnail } from "@/components/listing-thumbnail";
import { getCurrentUser } from "@/lib/auth";
import { getConversationSummaries, getMessages } from "@/lib/conversations";

export default async function ConversationPage({ params }: PageProps<"/inbox/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/inbox/${id}`);

  // Only returns the conversation if this user is in it.
  const [conversation] = await getConversationSummaries(user.id, id);
  if (!conversation) notFound();
  const messages = await getMessages(id);

  return (
    <div className="mx-auto flex h-[calc(100dvh-3.5rem-1px)] max-w-3xl flex-col">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <ListingThumbnail url={conversation.listing.coverImageUrl} className="size-10" />
        <div className="min-w-0">
          <Link href={`/users/${conversation.otherUser.username}`} className="font-medium hover:underline">
            {conversation.otherUser.displayName}
          </Link>
          <Link
            href={`/listings/${conversation.listing.id}`}
            className="block truncate text-sm text-muted-foreground hover:underline"
          >
            {conversation.listing.title}
          </Link>
        </div>
      </div>
      <ChatView conversationId={id} currentUserId={user.id} initialMessages={messages} />
    </div>
  );
}
