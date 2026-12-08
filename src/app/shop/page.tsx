import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeading } from "@/components/ui/page-heading";
import { ShopExperience } from "@/features/catalog/components/shop-experience";
import {
  catalogService,
  prepareCatalogRequest,
} from "@/features/catalog/services/catalog-service";

export const metadata: Metadata = {
  title: "Shop",
  description: "Shop the current SWAG streetwear drop.",
};

async function ShopContent({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  await prepareCatalogRequest();
  const products = await catalogService.listProducts();
  const query = await searchParams;
  const requestedCategory =
    typeof query.category === "string" ? query.category : "all";
  const initialCategory = products.some(
    (product) => product.category === requestedCategory,
  )
    ? requestedCategory
    : "all";

  return (
    <>
      <PageHeading
        label={products[0]
          ? `DROP ${String(products[0].dropNumber).padStart(3, "0")} / ${products[0].dropName}`
          : "COLLECTION ARCHIVE"}
        title="Shop the drop"
        description="A considered set of pieces for the hours that belong to you."
      />
      <ShopExperience
        key={initialCategory}
        products={products}
        initialCategory={initialCategory}
      />
    </>
  );
}

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <p role="status" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
          Loading the drop...
        </p>
      }
    >
      <ShopContent searchParams={searchParams} />
    </Suspense>
  );
}
