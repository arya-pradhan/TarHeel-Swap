"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { ListingThumbnail } from "@/components/listing-thumbnail";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fetchJson } from "@/lib/fetch-json";
import { formatPrice, statusLabels } from "@/lib/format";
import type { ListingStatus, MyListing, MyStats } from "@/lib/types";
import { listingStatuses } from "@/lib/validation";

const chartConfig = { count: { label: "Listings", color: "var(--color-carolina)" } } satisfies ChartConfig;

function errorMessage(err: unknown) {
  return err instanceof Error ? err.message : "Something went wrong";
}

async function fetchDashboard() {
  const [listingsResult, stats] = await Promise.all([
    fetchJson<{ listings: MyListing[] }>("/api/me/listings"),
    fetchJson<MyStats>("/api/me/stats"),
  ]);
  return { listings: listingsResult.listings, stats };
}

export function Dashboard() {
  const [listings, setListings] = useState<MyListing[] | null>(null);
  const [stats, setStats] = useState<MyStats | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  function show(data: Awaited<ReturnType<typeof fetchDashboard>>) {
    setListings(data.listings);
    setStats(data.stats);
  }

  useEffect(() => {
    fetchDashboard().then(show, (err: unknown) => toast.error(errorMessage(err)));
  }, []);

  async function update(listingId: string, request: { method: "PATCH" | "DELETE"; body?: unknown }, success: string) {
    setBusyId(listingId);
    try {
      await fetchJson(`/api/listings/${listingId}`, request);
      show(await fetchDashboard());
      toast.success(success);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  if (!listings || !stats) return <DashboardSkeleton />;

  const available = stats.byStatus.find((row) => row.status === "available")?.count ?? 0;
  const statCards = [
    { label: "Listings", value: listings.length },
    { label: "Available", value: available },
    { label: "Saves", value: stats.totalSaves },
    { label: "Conversations", value: stats.totalConversations },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.label}>
            <CardHeader>
              <CardDescription>{card.label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{card.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Listings by status</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-56 w-full">
            <BarChart
              accessibilityLayer
              data={stats.byStatus.map((row) => ({ label: statusLabels[row.status], count: row.count }))}
            >
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={6} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">My listings</h2>
          <Link href="/listings/new" className={buttonVariants({ size: "sm" })}>
            <PlusIcon />
            New listing
          </Link>
        </div>

        {listings.length === 0 ? (
          <div className="rounded-lg border border-dashed p-10 text-center">
            <p className="font-medium">You haven&apos;t listed anything yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Your listings, their saves and status show up here.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Listing</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Saves</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {listings.map((listing) => (
                <TableRow key={listing.id}>
                  <TableCell>
                    <Link href={`/listings/${listing.id}`} className="flex items-center gap-3 hover:underline">
                      <ListingThumbnail url={listing.coverImageUrl} className="size-10" />
                      <span className="max-w-32 truncate font-medium sm:max-w-48">{listing.title}</span>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <NativeSelect
                      size="sm"
                      className="min-w-28"
                      aria-label={`Status of ${listing.title}`}
                      value={listing.status}
                      disabled={busyId === listing.id}
                      onChange={(event) => {
                        const status = event.target.value as ListingStatus;
                        update(
                          listing.id,
                          { method: "PATCH", body: { status } },
                          `Marked ${statusLabels[status].toLowerCase()}`,
                        );
                      }}
                    >
                      {listingStatuses.map((status) => (
                        <NativeSelectOption key={status} value={status}>
                          {statusLabels[status]}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatPrice(listing.priceCents)}</TableCell>
                  <TableCell className="text-right tabular-nums">{listing.saveCount}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Link
                        href={`/listings/${listing.id}/edit`}
                        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                        aria-label={`Edit ${listing.title}`}
                      >
                        <PencilIcon />
                      </Link>
                      <AlertDialog>
                        <AlertDialogTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              disabled={busyId === listing.id}
                              aria-label={`Delete ${listing.title}`}
                            />
                          }
                        >
                          <Trash2Icon />
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete “{listing.title}”?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This removes the listing and its photos. It can&apos;t be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              variant="destructive"
                              onClick={() => update(listing.id, { method: "DELETE" }, "Listing deleted")}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-20 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl" />
      <Skeleton className="h-48 rounded-xl" />
    </div>
  );
}
