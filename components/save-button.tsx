"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { HeartIcon } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { fetchJson } from "@/lib/fetch-json";
import { cn } from "@/lib/utils";

type SaveButtonProps = {
  listingId: string;
  initialSaved: boolean;
  initialSaveCount: number;
  isLoggedIn: boolean;
};

export function SaveButton({ listingId, initialSaved, initialSaveCount, isLoggedIn }: SaveButtonProps) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [saveCount, setSaveCount] = useState(initialSaveCount);
  const [isPending, setIsPending] = useState(false);

  async function toggle() {
    if (!isLoggedIn) {
      router.push(`/login?next=/listings/${listingId}`);
      return;
    }

    const previous = { saved, saveCount };
    const nextSaved = !saved;
    // Update right away; roll back if the request fails.
    setSaved(nextSaved);
    setSaveCount(saveCount + (nextSaved ? 1 : -1));
    setIsPending(true);
    try {
      const result = await fetchJson<{ saved: boolean; saveCount: number }>(`/api/listings/${listingId}/save`, {
        method: nextSaved ? "POST" : "DELETE",
      });
      setSaved(result.saved);
      setSaveCount(result.saveCount);
    } catch (err) {
      setSaved(previous.saved);
      setSaveCount(previous.saveCount);
      toast.error(err instanceof Error ? err.message : "Couldn't update saved listings");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Button variant="outline" onClick={toggle} disabled={isPending} aria-pressed={saved}>
      <HeartIcon className={cn(saved && "fill-red-500 text-red-500")} />
      {saved ? "Saved" : "Save"} · {saveCount}
    </Button>
  );
}
