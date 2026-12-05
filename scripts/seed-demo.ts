// Usage: npm run db:seed-demo -- <username> [more usernames...]
// Adds ~20 demo listings (no photos) split between existing users. Listings a user already has
// with the same title are skipped, so it's safe to run again.
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { categories, listings, profiles } from "@/db/schema";
import type { ListingCondition, ListingStatus } from "@/lib/types";

type DemoListing = {
  title: string;
  description: string;
  priceCents: number;
  condition: ListingCondition;
  category: string;
  status?: ListingStatus;
};

const demoListings: DemoListing[] = [
  { title: "Campbell Biology, 12th edition", description: "Used for BIOL 101. Some highlighting in the first six chapters, otherwise clean. No access code.", priceCents: 4500, condition: "good", category: "textbooks" },
  { title: "Calculus: Early Transcendentals (Stewart)", description: "Hardcover, 8th edition. Covers MATH 231 and 232. Spine is a little worn.", priceCents: 3500, condition: "fair", category: "textbooks" },
  { title: "Intro to Algorithms (CLRS), 4th ed.", description: "Bought for COMP 550 and barely opened it. Like new.", priceCents: 6000, condition: "like_new", category: "textbooks" },
  { title: "Psychology 2e lab manual", description: "Never used, still in the shrink wrap. PSYC 101 at UNC.", priceCents: 1500, condition: "new", category: "textbooks" },
  { title: "IKEA Malm desk, white", description: "Fits under a lofted bed in Granville or Ehringhaus. Small scratch on the left corner. Pickup near Franklin St.", priceCents: 4000, condition: "good", category: "furniture" },
  { title: "Mini fridge, 3.1 cu ft", description: "Works perfectly, freezer compartment included. Cleaned and defrosted. You pick up.", priceCents: 7000, condition: "good", category: "furniture", status: "pending" },
  { title: "Futon with navy cover", description: "Folds flat into a full-size bed. Cover is washable. Moving out of my apartment on MLK.", priceCents: 9000, condition: "fair", category: "furniture" },
  { title: "Desk lamp with USB port", description: "Adjustable LED lamp, three brightness levels. Perfect for late nights in Davis.", priceCents: 1200, condition: "like_new", category: "furniture" },
  { title: "Bookshelf, 5 shelves", description: "Dark wood finish, about 6 feet tall. Already disassembled, all screws in a bag.", priceCents: 2500, condition: "good", category: "furniture", status: "sold" },
  { title: "TI-84 Plus CE graphing calculator", description: "Rechargeable, comes with the charging cable. Required for most STOR classes.", priceCents: 8000, condition: "like_new", category: "electronics" },
  { title: "Apple AirPods (2nd gen)", description: "Battery still lasts about 4 hours. Case has some scuffs. Ear tips cleaned.", priceCents: 5500, condition: "good", category: "electronics" },
  { title: "27\" Dell monitor", description: "1080p, HDMI and DisplayPort. Great second screen for coding. Stand included.", priceCents: 9500, condition: "good", category: "electronics" },
  { title: "Mechanical keyboard (brown switches)", description: "Tenkeyless, white backlight. Quieter than blue switches, roommate approved.", priceCents: 4000, condition: "like_new", category: "electronics", status: "sold" },
  { title: "Carolina vs. Duke basketball ticket", description: "One student ticket for the home game at the Dean Dome. Will transfer in the app.", priceCents: 12000, condition: "new", category: "tickets" },
  { title: "Football season pass, upper deck", description: "Can't make the rest of the season. Transfers through the athletics site.", priceCents: 6000, condition: "new", category: "tickets", status: "pending" },
  { title: "Spring concert ticket at Memorial Hall", description: "General admission, one ticket. Selling at face value.", priceCents: 3000, condition: "new", category: "tickets" },
  { title: "UNC hoodie, Carolina blue, size M", description: "Bought at Student Stores, worn a handful of times. No stains.", priceCents: 2500, condition: "like_new", category: "clothing" },
  { title: "North Face rain jacket, women's S", description: "Black, waterproof, packs into its own pocket. Small tear on the cuff.", priceCents: 3500, condition: "fair", category: "clothing" },
  { title: "Bike lock (U-lock with cable)", description: "Kryptonite lock with two keys. Free to whoever picks it up first.", priceCents: 0, condition: "good", category: "other" },
  { title: "Twin XL sheet set", description: "Fits dorm mattresses. Washed and folded, grey.", priceCents: 1000, condition: "good", category: "other" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

async function seedDemo() {
  const usernames = process.argv.slice(2);
  if (usernames.length === 0) {
    console.error("Usage: npm run db:seed-demo -- <username> [more usernames...]");
    process.exit(1);
  }

  const sellers = await db.select().from(profiles).where(inArray(profiles.username, usernames));
  const missing = usernames.filter((username) => !sellers.some((seller) => seller.username === username));
  if (missing.length) {
    console.error(`No profile for: ${missing.join(", ")}. Each user must log in once before seeding.`);
    process.exit(1);
  }

  const categoryIds = new Map((await db.select().from(categories)).map((category) => [category.slug, category.id]));
  const orderedSellers = usernames.map((username) => sellers.find((seller) => seller.username === username)!);

  let created = 0;
  for (const [sellerIndex, seller] of orderedSellers.entries()) {
    const mine = demoListings.filter((_, index) => index % orderedSellers.length === sellerIndex);
    const existingTitles = new Set(
      (
        await db
          .select({ title: listings.title })
          .from(listings)
          .where(and(eq(listings.sellerId, seller.id), inArray(listings.title, mine.map((listing) => listing.title))))
      ).map((row) => row.title),
    );

    const rows = mine
      .filter((listing) => !existingTitles.has(listing.title))
      .map((listing, index) => {
        const categoryId = categoryIds.get(listing.category);
        if (!categoryId) throw new Error(`Category "${listing.category}" is missing. Run npm run db:seed first.`);
        // Spread over the last ~3 weeks, so none are old enough for the 30-day expiry job.
        const createdAt = new Date(Date.now() - (index * orderedSellers.length + sellerIndex) * DAY_MS);
        return {
          sellerId: seller.id,
          categoryId,
          title: listing.title,
          description: listing.description,
          priceCents: listing.priceCents,
          condition: listing.condition,
          status: listing.status ?? "available",
          createdAt,
          updatedAt: createdAt,
        };
      });

    if (rows.length) await db.insert(listings).values(rows);
    created += rows.length;
    console.log(`@${seller.username}: added ${rows.length}, skipped ${mine.length - rows.length} already there.`);
  }

  console.log(`Done. ${created} demo listings created.`);
  process.exit(0);
}

seedDemo().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
