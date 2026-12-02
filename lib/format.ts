import type { ListingCondition, ListingStatus } from "@/lib/types";

export function formatPrice(priceCents: number) {
  if (priceCents === 0) return "Free";
  const wholeDollars = priceCents % 100 === 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    ...(wholeDollars && { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
  }).format(priceCents / 100);
}

export const conditionLabels: Record<ListingCondition, string> = {
  new: "New",
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
};

export const statusLabels: Record<ListingStatus, string> = {
  available: "Available",
  pending: "Pending",
  sold: "Sold",
  expired: "Expired",
};
