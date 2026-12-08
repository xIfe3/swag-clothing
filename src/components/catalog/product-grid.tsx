import type { Product } from "@/features/catalog/types";
import { ProductCard } from "@/components/catalog/product-card";

export function ProductGrid({
  products,
  layout = "grid",
}: {
  products: readonly Product[];
  layout?: "grid" | "lookbook";
}) {
  if (products.length === 0) {
    return (
      <div className="border-y border-ink/20 py-14">
        <h2 className="font-display text-3xl font-bold uppercase">
          Nothing in this edit
        </h2>
        <p className="mt-2 text-sm text-ink/70">
          Change the filters or check back when the next drop lands.
        </p>
      </div>
    );
  }

  return (
    <div
      className={
        layout === "lookbook"
          ? "grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2"
          : "grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-3 xl:grid-cols-4"
      }
    >
      {products.map((product) => (
        <ProductCard key={product.id} product={product} layout={layout} />
      ))}
    </div>
  );
}
