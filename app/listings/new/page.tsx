import { redirect } from "next/navigation";

import { ListingForm } from "@/components/listing-form";
import { getCurrentUser } from "@/lib/auth";
import { getCategories } from "@/lib/listings";

export default async function NewListingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/listings/new");

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-6 text-2xl font-semibold">New listing</h1>
      <ListingForm userId={user.id} categories={await getCategories()} />
    </div>
  );
}
