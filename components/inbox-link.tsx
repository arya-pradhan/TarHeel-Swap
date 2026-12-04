"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { InboxIcon } from "lucide-react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { toast } from "sonner";

import { fetchJson } from "@/lib/fetch-json";
import { createClient } from "@/lib/supabase/client";

// ChatView dispatches this with the new total after it marks a conversation read.
export const UNREAD_COUNT_EVENT = "unread-count";

type MessageRow = { conversation_id: string; sender_id: string; body: string };

type InboxLinkProps = { userId: string; initialCount: number; className?: string; labelClassName?: string };

export function InboxLink({ userId, initialCount, className, labelClassName }: InboxLinkProps) {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const [unreadCount, setUnreadCount] = useState(initialCount);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const supabase = createClient();
    let channel: RealtimeChannel | null = null;
    let isCleanedUp = false;

    function refetch() {
      fetchJson<{ unreadCount: number }>("/api/me/unread").then((result) => setUnreadCount(result.unreadCount), () => {});
    }

    async function subscribe() {
      // RLS only sends this user the messages from conversations they're in.
      const { data } = await supabase.auth.getSession();
      await supabase.realtime.setAuth(data.session?.access_token ?? null);
      if (isCleanedUp) return;

      channel = supabase
        .channel(`unread:${userId}`)
        .on<MessageRow>("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, ({ new: row }) => {
          // The open chat marks it read itself, and reports the new count.
          if (row.sender_id === userId || pathnameRef.current === `/inbox/${row.conversation_id}`) return;
          setUnreadCount((count) => count + 1);
          if (pathnameRef.current === "/inbox") router.refresh();
          toast("New message", {
            description: row.body.length > 80 ? `${row.body.slice(0, 80)}…` : row.body,
            action: { label: "Open", onClick: () => router.push(`/inbox/${row.conversation_id}`) },
          });
        })
        .subscribe();
    }

    // Catch up on anything missed while the tab was in the background.
    function handleVisibility() {
      if (document.visibilityState === "visible") refetch();
    }
    function handleCount(event: Event) {
      setUnreadCount((event as CustomEvent<number>).detail);
    }

    subscribe();
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener(UNREAD_COUNT_EVENT, handleCount);
    return () => {
      isCleanedUp = true;
      if (channel) supabase.removeChannel(channel);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener(UNREAD_COUNT_EVENT, handleCount);
    };
  }, [userId, router]);

  return (
    <Link
      href="/inbox"
      className={className}
      aria-label={unreadCount > 0 ? `Inbox, ${unreadCount} unread ${unreadCount === 1 ? "message" : "messages"}` : "Inbox"}
    >
      {/* The margin keeps the badge clear of the label next to it. */}
      <span className="relative flex md:mr-1.5">
        <InboxIcon />
        {unreadCount > 0 && (
          <span
            key={unreadCount}
            aria-hidden
            className="absolute -top-2 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-bold text-white tabular-nums ring-2 ring-band motion-safe:animate-pop"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </span>
      <span className={labelClassName}>Inbox</span>
    </Link>
  );
}
