import { redirect } from "next/navigation";

import { ListingForm } from "@/components/listing-form";
import { PageBanner } from "@/components/page-banner";
import { getCurrentUser } from "@/lib/auth";
import { getCategories } from "@/lib/listings";

export default async function NewListingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/listings/new");

  return (
    <>
      <PageBanner
        title="Sell something"
        description="Add a few photos, say what it is, set a price. Listings stay up for 30 days."
      />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <ListingForm userId={user.id} categories={await getCategories()} />
      </div>
    </>
  );
}
