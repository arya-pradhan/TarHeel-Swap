import "server-only";
import { and, asc, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { categories, listingImages, listings, profiles, savedListings } from "@/db/schema";
import type { ListingDetail, ListingSummary, MyListing } from "@/lib/types";
import type { ListingsQuery } from "@/lib/validation";

const PAGE_SIZE = 20;

export function getCategories() {
  return db.select().from(categories).orderBy(asc(categories.id));
}

export function publicImageUrl(storagePath: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-images/${storagePath}`;
}

// Selected with listings joined to categories. The cover is the lowest-position image,
// fetched in the same query so the grid needs one round trip.
export const listingSummaryColumns = {
  id: listings.id,
  title: listings.title,
  priceCents: listings.priceCents,
  condition: listings.condition,
  status: listings.status,
  createdAt: listings.createdAt,
  category: { id: categories.id, name: categories.name, slug: categories.slug },
  coverPath: sql<string | null>`(
    select ${listingImages.storagePath} from ${listingImages}
    where ${listingImages.listingId} = ${listings.id}
    order by ${listingImages.position} limit 1
  )`,
};

type ListingSummaryRow = {
  id: string;
  title: string;
  priceCents: number;
  condition: ListingSummary["condition"];
  status: ListingSummary["status"];
  createdAt: Date;
  category: ListingSummary["category"];
  coverPath: string | null;
};

export function toListingSummary(row: ListingSummaryRow): ListingSummary {
  return {
    id: row.id,
    title: row.title,
    priceCents: row.priceCents,
    condition: row.condition,
    status: row.status,
    category: row.category,
    coverImageUrl: row.coverPath ? publicImageUrl(row.coverPath) : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toListingDetail(
  row: ListingSummaryRow & {
    description: string;
    seller: ListingDetail["seller"];
    saveCount: number;
    savedByMe: boolean;
  },
  images: { id: string; storagePath: string; position: number }[],
): ListingDetail {
  return {
    ...toListingSummary(row),
    description: row.description,
    images: images.map((image) => ({
      id: image.id,
      url: publicImageUrl(image.storagePath),
      position: image.position,
    })),
    seller: row.seller,
    saveCount: row.saveCount,
    savedByMe: row.savedByMe,
  };
}

function escapeLikePattern(text: string) {
  return text.replace(/[\\%_]/g, "\\$&");
}

export async function searchListings(query: ListingsQuery) {
  const filters: (SQL | undefined)[] = [eq(listings.status, "available")];
  if (query.q) {
    const pattern = `%${escapeLikePattern(query.q)}%`;
    filters.push(or(ilike(listings.title, pattern), ilike(listings.description, pattern)));
  }
  if (query.category) filters.push(eq(categories.slug, query.category));
  if (query.minPrice !== undefined) filters.push(gte(listings.priceCents, query.minPrice));
  if (query.maxPrice !== undefined) filters.push(lte(listings.priceCents, query.maxPrice));
  if (query.condition) filters.push(eq(listings.condition, query.condition));
  if (query.cursor) {
    filters.push(
      sql`(${listings.createdAt}, ${listings.id}) < (${query.cursor.createdAt}::timestamptz, ${query.cursor.id}::uuid)`,
    );
  }

  const rows = await db
    .select({
      ...listingSummaryColumns,
      cursorTime: sql<string>`to_char(${listings.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(listings)
    .innerJoin(categories, eq(listings.categoryId, categories.id))
    .where(and(...filters))
    .orderBy(desc(listings.createdAt), desc(listings.id))
    .limit(PAGE_SIZE + 1);

  const page = rows.slice(0, PAGE_SIZE);
  const last = page.at(-1);
  const nextCursor =
    rows.length > PAGE_SIZE && last
      ? Buffer.from(`${last.cursorTime}|${last.id}`).toString("base64url")
      : null;

  return { listings: page.map(toListingSummary), nextCursor };
}

export async function getListingDetail(id: string, viewerId: string | null): Promise<ListingDetail | null> {
  const [row] = await db
    .select({
      ...listingSummaryColumns,
      description: listings.description,
      seller: {
        id: profiles.id,
        username: profiles.username,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
      },
      saveCount: sql<number>`(select count(*) from ${savedListings} where ${savedListings.listingId} = ${listings.id})::int`,
      savedByMe: viewerId
        ? sql<boolean>`exists(select 1 from ${savedListings} where ${savedListings.listingId} = ${listings.id} and ${savedListings.userId} = ${viewerId})`
        : sql<boolean>`false`,
    })
    .from(listings)
    .innerJoin(categories, eq(listings.categoryId, categories.id))
    .innerJoin(profiles, eq(listings.sellerId, profiles.id))
    .where(eq(listings.id, id));
  if (!row) return null;

  const images = await db
    .select()
    .from(listingImages)
    .where(eq(listingImages.listingId, id))
    .orderBy(asc(listingImages.position));

  return toListingDetail(row, images);
}

export async function getPublicProfile(username: string) {
  const [[profile], rows] = await Promise.all([
    db
      .select({
        username: profiles.username,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
        bio: profiles.bio,
      })
      .from(profiles)
      .where(eq(profiles.username, username)),
    db
      .select(listingSummaryColumns)
      .from(listings)
      .innerJoin(categories, eq(listings.categoryId, categories.id))
      .innerJoin(profiles, eq(listings.sellerId, profiles.id))
      .where(and(eq(profiles.username, username), eq(listings.status, "available")))
      .orderBy(desc(listings.createdAt)),
  ]);
  if (!profile) return null;
  return { profile, listings: rows.map(toListingSummary) };
}

export async function getSavedListings(userId: string) {
  const rows = await db
    .select(listingSummaryColumns)
    .from(savedListings)
    .innerJoin(listings, eq(savedListings.listingId, listings.id))
    .innerJoin(categories, eq(listings.categoryId, categories.id))
    .where(eq(savedListings.userId, userId))
    .orderBy(desc(savedListings.createdAt));
  return rows.map(toListingSummary);
}

// All of the user's listings, any status, with how many people saved each.
export async function getMyListings(userId: string): Promise<MyListing[]> {
  const rows = await db
    .select({
      ...listingSummaryColumns,
      saveCount: sql<number>`(select count(*) from ${savedListings} where ${savedListings.listingId} = ${listings.id})::int`,
    })
    .from(listings)
    .innerJoin(categories, eq(listings.categoryId, categories.id))
    .where(eq(listings.sellerId, userId))
    .orderBy(desc(listings.createdAt));
  return rows.map((row) => ({ ...toListingSummary(row), saveCount: row.saveCount }));
}
