import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, listings } from "@/db/schema";
import { jsonError, parseJsonBody } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getListingDetail, searchListings } from "@/lib/listings";
import { listingInputSchema, parseListingsQuery } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const query = parseListingsQuery(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) return jsonError(query.error.issues[0]?.message ?? "Invalid query", 400);
  return Response.json(await searchListings(query.data));
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not logged in", 401);

  const input = await parseJsonBody(request, listingInputSchema);
  if (input instanceof Response) return input;

  const [category] = await db.select().from(categories).where(eq(categories.id, input.categoryId));
  if (!category) return jsonError("Category not found", 400);

  const [created] = await db
    .insert(listings)
    .values({ ...input, sellerId: user.id })
    .returning({ id: listings.id });

  const listing = await getListingDetail(created.id, user.id);
  return Response.json({ listing }, { status: 201 });
}
