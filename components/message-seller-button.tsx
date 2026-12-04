"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MessageCircleIcon } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { fetchJson } from "@/lib/fetch-json";

export function MessageSellerButton({ listingId, isLoggedIn }: { listingId: string; isLoggedIn: boolean }) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function openConversation() {
    if (!isLoggedIn) {
      router.push(`/login?next=/listings/${listingId}`);
      return;
    }
    setIsPending(true);
    try {
      const { conversation } = await fetchJson<{ conversation: { id: string } }>("/api/conversations", {
        method: "POST",
        body: { listingId },
      });
      router.push(`/inbox/${conversation.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't start the conversation");
      setIsPending(false);
    }
  }

  return (
    <Button onClick={openConversation} disabled={isPending}>
      <MessageCircleIcon />
      {isPending ? "Opening…" : "Message seller"}
    </Button>
  );
}
