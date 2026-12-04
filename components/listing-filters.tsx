"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PlusIcon, SearchIcon } from "lucide-react";

import { PriceInput } from "@/components/price-input";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { conditionLabels } from "@/lib/format";
import type { Category, ListingCondition } from "@/lib/types";
import { cn } from "@/lib/utils";
import { listingConditions, type ListingsQuery } from "@/lib/validation";

function centsToDollarInput(cents: number | undefined) {
  return cents === undefined ? "" : String(cents / 100);
}

export function ListingFilters({ categories, filters }: { categories: Category[]; filters: ListingsQuery }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q ?? "");
  const [category, setCategory] = useState(filters.category ?? "");
  const [condition, setCondition] = useState<ListingCondition | "">(filters.condition ?? "");
  const [minDollars, setMinDollars] = useState(centsToDollarInput(filters.minPrice));
  const [maxDollars, setMaxDollars] = useState(centsToDollarInput(filters.maxPrice));

  function search(nextCategory = category) {
    // The URL holds prices in cents, like the API.
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (nextCategory) params.set("category", nextCategory);
    if (condition) params.set("condition", condition);
    if (minDollars) params.set("minPrice", String(Math.round(Number(minDollars) * 100)));
    if (maxDollars) params.set("maxPrice", String(Math.round(Number(maxDollars) * 100)));
    startTransition(() => router.push(params.size ? `/?${params}` : "/", { scroll: false }));
  }

  function pickCategory(slug: string) {
    setCategory(slug);
    search(slug);
  }

  const hasFilters = Boolean(filters.q || filters.category || filters.condition || filters.minPrice || filters.maxPrice);
  const categoryChips = [{ slug: "", name: "All" }, ...categories];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        search();
      }}
      className="flex flex-col gap-5"
      aria-busy={isPending}
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            name="q"
            placeholder="Search textbooks, couches, tickets…"
            aria-label="Search listings"
            maxLength={100}
            className="h-12 rounded-xl pl-11 text-base md:text-base"
            value={q}
            onChange={(event) => setQ(event.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button
            type="submit"
            disabled={isPending}
            className="h-12 flex-1 rounded-xl bg-carolina px-6 text-base font-semibold text-black hover:bg-carolina/85 sm:flex-none"
          >
            {isPending ? "Searching…" : "Search"}
          </Button>
          <Link
            href="/listings/new"
            className={buttonVariants({ variant: "outline", className: "h-12 flex-1 rounded-xl px-5 text-base sm:flex-none" })}
          >
            <PlusIcon />
            Sell something
          </Link>
        </div>
      </div>

      <div role="group" aria-label="Category" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {categoryChips.map((chip) => {
          const isSelected = category === chip.slug;
          return (
            <button
              key={chip.slug || "all"}
              type="button"
              aria-pressed={isSelected}
              onClick={() => pickCategory(chip.slug)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
                isSelected
                  ? "border-carolina bg-carolina text-black"
                  : "border-foreground/15 text-foreground/75 hover:border-foreground/40 hover:text-foreground",
              )}
            >
              {chip.name}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="filter-condition" className="text-muted-foreground">
            Condition
          </Label>
          <NativeSelect
            id="filter-condition"
            className="w-36"
            value={condition}
            onChange={(event) => setCondition(event.target.value as ListingCondition | "")}
          >
            <NativeSelectOption value="">Any</NativeSelectOption>
            {listingConditions.map((option) => (
              <NativeSelectOption key={option} value={option}>
                {conditionLabels[option]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="filter-min" className="text-muted-foreground">
            Price range
          </Label>
          <div className="flex items-center gap-2">
            <PriceInput id="filter-min" aria-label="Minimum price" placeholder="Min" className="w-24" value={minDollars} onValueChange={setMinDollars} />
            <span className="text-muted-foreground">to</span>
            <PriceInput aria-label="Maximum price" placeholder="Max" className="w-24" value={maxDollars} onValueChange={setMaxDollars} />
          </div>
        </div>
        <Button type="submit" variant="secondary" disabled={isPending}>
          Apply
        </Button>
        {hasFilters && (
          <Link href="/" scroll={false} className={buttonVariants({ variant: "ghost", className: "text-muted-foreground" })}>
            Clear filters
          </Link>
        )}
      </div>
    </form>
  );
}
