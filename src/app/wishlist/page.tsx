import type { Metadata } from "next";
import { AccountNavigation } from "@/components/account/account-navigation";
import { PageHeading } from "@/components/ui/page-heading";
import { WishlistContent } from "@/features/account/components/wishlist-content";
import {
  catalogService,
  prepareCatalogRequest,
} from "@/features/catalog/services/catalog-service";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Your saved pieces from the SWAG Drop Archive.",
};

export default async function WishlistPage() {
  await prepareCatalogRequest();
  const products = await catalogService.listProducts();

  return (
    <>
      <PageHeading title="Saved pieces" />
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <AccountNavigation active="wishlist" />
        <WishlistContent products={products} />
      </section>
    </>
  );
}
