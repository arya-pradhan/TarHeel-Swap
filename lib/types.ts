import type { listingConditions, listingStatuses } from "@/lib/validation";

export type ListingCondition = (typeof listingConditions)[number];
export type ListingStatus = (typeof listingStatuses)[number];

export type Category = { id: number; name: string; slug: string };

export type ListingSummary = {
  id: string;
  title: string;
  priceCents: number;
  condition: ListingCondition;
  status: ListingStatus;
  category: Category;
  coverImageUrl: string | null;
  createdAt: string;
};

export type ListingDetail = ListingSummary & {
  description: string;
  images: { id: string; url: string; position: number }[];
  seller: { id: string; username: string; displayName: string; avatarUrl: string | null };
  saveCount: number;
  savedByMe: boolean;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
};
