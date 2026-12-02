import { getCategories } from "@/lib/listings";

export async function GET() {
  return Response.json({ categories: await getCategories() });
}
