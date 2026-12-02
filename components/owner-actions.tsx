"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { fetchJson } from "@/lib/fetch-json";
import type { ListingStatus } from "@/lib/types";

export function OwnerActions({ listingId, status }: { listingId: string; status: ListingStatus }) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setIsBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsBusy(false);
    }
  }

  const markSold = () =>
    run(async () => {
      await fetchJson(`/api/listings/${listingId}`, { method: "PATCH", body: { status: "sold" } });
      router.refresh();
    });

  const deleteListing = () =>
    run(async () => {
      await fetchJson(`/api/listings/${listingId}`, { method: "DELETE" });
      router.push("/");
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Link href={`/listings/${listingId}/edit`} className={buttonVariants({ variant: "outline" })}>
          Edit
        </Link>
        {status !== "sold" && (
          <Button variant="outline" onClick={markSold} disabled={isBusy}>
            Mark sold
          </Button>
        )}
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="destructive" disabled={isBusy} />}>Delete</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this listing?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes the listing and its photos. It can&apos;t be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={deleteListing}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
