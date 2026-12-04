import { z } from "zod";

export const listingConditions = ["new", "like_new", "good", "fair"] as const;
export const listingStatuses = ["available", "pending", "sold", "expired"] as const;

export const MAX_IMAGES_PER_LISTING = 5;

export const listingInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(100, "Title must be 100 characters or less"),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(5000, "Description must be 5,000 characters or less"),
  priceCents: z
    .number("Price is required")
    .int("Price must be whole cents")
    .min(0, "Price can't be negative")
    .max(10_000_000, "Price must be $100,000 or less"),
  condition: z.enum(listingConditions, "Choose a condition"),
  categoryId: z.number("Choose a category").int().positive("Choose a category"),
});

export const listingUpdateSchema = listingInputSchema
  .partial()
  .extend({ status: z.enum(listingStatuses).optional() })
  .refine((update) => Object.values(update).some((value) => value !== undefined), "Nothing to update");

export const listingImageInputSchema = z.object({
  storagePath: z.string().min(1).max(500),
  position: z
    .number()
    .int()
    .min(0)
    .max(MAX_IMAGES_PER_LISTING - 1),
});

export const conversationInputSchema = z.object({ listingId: z.uuid() });

export const messageInputSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Message can't be empty")
    .max(1000, "Message must be 1,000 characters or less"),
});

// Cursor = base64url("<created_at with microseconds>|<id>"). Microseconds matter: rows inserted
// in the same millisecond would otherwise be skipped between pages.
const cursorSchema = z
  .string()
  .max(200)
  .transform((cursor, ctx) => {
    const [createdAt, id] = Buffer.from(cursor, "base64url").toString().split("|");
    const parsed = z.object({ createdAt: z.iso.datetime({ precision: 6 }), id: z.uuid() }).safeParse({ createdAt, id });
    if (!parsed.success) {
      ctx.addIssue({ code: "custom", message: "Invalid cursor" });
      return z.NEVER;
    }
    return parsed.data;
  });

export const listingsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().max(50).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  condition: z.enum(listingConditions).optional(),
  cursor: cursorSchema.optional(),
});

export type ListingsQuery = z.infer<typeof listingsQuerySchema>;

// Empty query params ("?q=") mean "no filter", not an empty or zero value.
export function parseListingsQuery(params: Record<string, string | string[] | undefined>) {
  const nonEmpty = Object.entries(params).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== "",
  );
  return listingsQuerySchema.safeParse(Object.fromEntries(nonEmpty));
}

// Empty bio clears it. avatarUrl must point into the user's own avatars folder; the route checks that.
export const profileUpdateSchema = z
  .object({
    displayName: z.string().trim().min(1, "Display name is required").max(50, "Display name must be 50 characters or less"),
    bio: z
      .string()
      .trim()
      .max(500, "Bio must be 500 characters or less")
      .transform((bio) => bio || null)
      .nullable(),
    avatarUrl: z.url().max(500).nullable(),
  })
  .partial()
  .refine((update) => Object.values(update).some((value) => value !== undefined), "Nothing to update");
