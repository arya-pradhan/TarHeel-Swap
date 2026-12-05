import { createBrowserClient } from '@supabase/ssr'
import type { RealtimeChannel } from '@supabase/supabase-js'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

// A `messages` row as Supabase Realtime sends it (database column names).
export type MessageRow = { id: string; conversation_id: string; sender_id: string; body: string; created_at: string }

// Calls `onInsert` for each new message this user may see. Returns the cleanup for useEffect.
export function subscribeToNewMessages(
  channelName: string,
  onInsert: (row: MessageRow) => void,
  options: { filter?: string; onSubscribed?: () => void } = {}
) {
  const supabase = createClient()
  let channel: RealtimeChannel | null = null
  let isCleanedUp = false

  // Join with the user's token, so the messages RLS policy lets this user's rows through.
  supabase.auth.getSession().then(async ({ data }) => {
    await supabase.realtime.setAuth(data.session?.access_token ?? null)
    if (isCleanedUp) return
    channel = supabase
      .channel(channelName)
      .on<MessageRow>(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: options.filter },
        ({ new: row }) => onInsert(row)
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') options.onSubscribed?.()
      })
  })

  return () => {
    isCleanedUp = true
    if (channel) supabase.removeChannel(channel)
  }
}
