import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetail } from "@/features/catalog/components/product-detail";
import { ProductDetailSkeleton } from "@/features/catalog/components/product-detail-skeleton";
import {
  catalogService,
  prepareCatalogRequest,
} from "@/features/catalog/services/catalog-service";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  await prepareCatalogRequest();
  const product = await catalogService.getProductBySlug(slug);
  return product
    ? {
        title: product.name,
        description: product.description,
      }
    : { title: "Product not found" };
}

export async function generateStaticParams() {
  if (process.env.CATALOG_SOURCE === "postgres") return [];
  const products = await catalogService.listProducts();
  return products.map((product) => ({ slug: product.slug }));
}

async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  await prepareCatalogRequest();
  const products = await catalogService.listProducts();
  const product = await catalogService.getProductBySlug(slug);
  if (!product) notFound();

  return <ProductDetail product={product} products={products} />;
}

export default function ProductPage(props: ProductPageProps) {
  return (
    <Suspense
      fallback={<ProductDetailSkeleton />}
    >
      <ProductContent {...props} />
    </Suspense>
  );
}
