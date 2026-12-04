"use client";

import { useSyncExternalStore } from "react";

function formatTime(iso: string) {
  const date = new Date(iso);
  const isToday = date.toDateString() === new Date().toDateString();
  return isToday
    ? date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const subscribe = () => () => {};

// Formats in the viewer's time zone. The server renders nothing, since it doesn't know that zone.
export function LocalTime({ iso, className }: { iso: string; className?: string }) {
  const text = useSyncExternalStore(subscribe, () => formatTime(iso), () => "");
  return (
    <time dateTime={iso} className={className}>
      {text}
    </time>
  );
}
