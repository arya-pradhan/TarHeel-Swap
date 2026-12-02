import { db } from "@/db";
import { categories } from "@/db/schema";

const categoryNames = ["Textbooks", "Furniture", "Electronics", "Tickets", "Clothing", "Other"];

async function seed() {
  await db
    .insert(categories)
    .values(categoryNames.map((name) => ({ name, slug: name.toLowerCase() })))
    .onConflictDoNothing();
  console.log("Categories seeded.");
  process.exit(0);
}

seed();
