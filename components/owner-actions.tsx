"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { toast } from "sonner";

import { DeleteListingDialog } from "@/components/delete-listing-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { fetchJson } from "@/lib/fetch-json";
import type { ListingStatus } from "@/lib/types";

export function OwnerActions({ listingId, status }: { listingId: string; status: ListingStatus }) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setIsBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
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
    <div className="flex flex-wrap gap-2">
      <Link href={`/listings/${listingId}/edit`} className={buttonVariants({ variant: "outline" })}>
        Edit
      </Link>
      {status !== "sold" && (
        <Button variant="outline" onClick={markSold} disabled={isBusy}>
          Mark sold
        </Button>
      )}
      <DeleteListingDialog
        title="Delete this listing?"
        onDelete={deleteListing}
        trigger={<Button variant="destructive" disabled={isBusy} />}
      >
        Delete
      </DeleteListingDialog>
    </div>
  );
}
