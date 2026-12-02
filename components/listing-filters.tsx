"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { conditionLabels } from "@/lib/format";
import type { Category, ListingCondition } from "@/lib/types";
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

  function applyFilters(event: React.FormEvent) {
    event.preventDefault();
    // The URL holds prices in cents, like the API.
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category) params.set("category", category);
    if (condition) params.set("condition", condition);
    if (minDollars) params.set("minPrice", String(Math.round(Number(minDollars) * 100)));
    if (maxDollars) params.set("maxPrice", String(Math.round(Number(maxDollars) * 100)));
    startTransition(() => router.push(params.size ? `/?${params}` : "/"));
  }

  return (
    <form onSubmit={applyFilters} className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Input
          type="search"
          name="q"
          placeholder="Search textbooks, couches, tickets…"
          aria-label="Search listings"
          maxLength={100}
          value={q}
          onChange={(event) => setQ(event.target.value)}
        />
        <Button type="submit" disabled={isPending}>
          <SearchIcon />
          {isPending ? "Searching…" : "Search"}
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
        <div className="grid gap-1">
          <Label htmlFor="filter-category">Category</Label>
          <NativeSelect id="filter-category" className="w-full sm:w-40" value={category} onChange={(event) => setCategory(event.target.value)}>
            <NativeSelectOption value="">All</NativeSelectOption>
            {categories.map((option) => (
              <NativeSelectOption key={option.id} value={option.slug}>
                {option.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-1">
          <Label htmlFor="filter-condition">Condition</Label>
          <NativeSelect
            id="filter-condition"
            className="w-full sm:w-36"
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
        <div className="grid gap-1">
          <Label htmlFor="filter-min">Min price ($)</Label>
          <Input
            id="filter-min"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            className="sm:w-28"
            value={minDollars}
            onChange={(event) => setMinDollars(event.target.value)}
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="filter-max">Max price ($)</Label>
          <Input
            id="filter-max"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            className="sm:w-28"
            value={maxDollars}
            onChange={(event) => setMaxDollars(event.target.value)}
          />
        </div>
        <Link href="/" className={buttonVariants({ variant: "ghost" })}>
          Clear
        </Link>
      </div>
    </form>
  );
}
