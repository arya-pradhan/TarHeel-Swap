"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SendIcon } from "lucide-react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { toast } from "sonner";

import { UNREAD_COUNT_EVENT } from "@/components/inbox-link";
import { LocalTime } from "@/components/local-time";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { fetchJson } from "@/lib/fetch-json";
import { createClient } from "@/lib/supabase/client";
import type { Message } from "@/lib/types";
import { cn } from "@/lib/utils";

// A `messages` row as Supabase Realtime sends it (database column names).
type MessageRow = { id: string; conversation_id: string; sender_id: string; body: string; created_at: string };

type ChatViewProps = { conversationId: string; currentUserId: string; initialMessages: Message[] };

export function ChatView({ conversationId, currentUserId, initialMessages }: ChatViewProps) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // Adds messages we aren't showing yet. The sender gets their own message twice
  // (from the POST response and from Realtime), so ids already shown are skipped.
  const addMessages = useCallback((incoming: Message[]) => {
    setMessages((current) => {
      const shownIds = new Set(current.map((message) => message.id));
      const newMessages = incoming.filter((message) => !shownIds.has(message.id));
      if (newMessages.length === 0) return current;
      return [...current, ...newMessages].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    });
  }, []);

  useEffect(() => {
    // Reading the chat clears its unread messages; the nav badge picks up the new total.
    function markRead() {
      fetchJson<{ unreadCount: number }>(`/api/conversations/${conversationId}/read`, { method: "POST" }).then(
        (result) => window.dispatchEvent(new CustomEvent(UNREAD_COUNT_EVENT, { detail: result.unreadCount })),
        () => {},
      );
    }

    const supabase = createClient();
    let channel: RealtimeChannel | null = null;
    let isCleanedUp = false;

    async function subscribe() {
      // Join with the user's token, so the messages RLS policy lets this user's rows through.
      const { data } = await supabase.auth.getSession();
      await supabase.realtime.setAuth(data.session?.access_token ?? null);
      if (isCleanedUp) return;

      channel = supabase
        .channel(`messages:${conversationId}`)
        .on<MessageRow>(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
          ({ new: row }) => {
            addMessages([
              {
                id: row.id,
                conversationId: row.conversation_id,
                senderId: row.sender_id,
                body: row.body,
                createdAt: new Date(row.created_at).toISOString(),
              },
            ]);
            if (row.sender_id !== currentUserId) markRead();
          },
        )
        .subscribe((status) => {
          // Catch anything sent between the page render and the subscription starting.
          if (status === "SUBSCRIBED") {
            fetchJson<{ messages: Message[] }>(`/api/conversations/${conversationId}/messages`)
              .then((result) => addMessages(result.messages))
              .catch(() => {});
          }
        });
    }

    markRead();
    subscribe();
    return () => {
      isCleanedUp = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [conversationId, currentUserId, addMessages]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  async function send() {
    const body = draft.trim();
    if (!body || isSending) return;
    setIsSending(true);
    try {
      const { message } = await fetchJson<{ message: Message }>(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        body: { body },
      });
      addMessages([message]);
      setDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Message not sent");
    } finally {
      setIsSending(false);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends; Shift+Enter falls through and adds a new line.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  return (
    <>
      <div ref={listRef} className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <p className="m-auto text-sm text-muted-foreground">No messages yet. Say hi!</p>
        )}
        {messages.map((message) => {
          const isMine = message.senderId === currentUserId;
          return (
            <div key={message.id} className={cn("flex max-w-[80%] flex-col", isMine ? "self-end items-end" : "self-start")}>
              <p
                className={cn(
                  "rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words",
                  isMine ? "bg-primary text-primary-foreground" : "bg-muted",
                )}
              >
                {message.body}
              </p>
              <LocalTime iso={message.createdAt} className="mt-0.5 px-1 text-xs text-muted-foreground" />
            </div>
          );
        })}
      </div>
      <form
        className="flex flex-col gap-1 border-t p-3"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <div className="flex items-end gap-2">
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Write a message…"
            aria-label="Message"
            maxLength={1000}
            rows={1}
            className="max-h-40 min-h-9 resize-none"
          />
          <Button type="submit" size="icon-lg" disabled={isSending || !draft.trim()} aria-label="Send">
            <SendIcon />
          </Button>
        </div>
      </form>
    </>
  );
}
