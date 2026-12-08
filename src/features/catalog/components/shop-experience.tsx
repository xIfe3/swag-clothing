"use client";

import { useMemo, useState } from "react";
import type { GarmentSize, Product } from "@/features/catalog/types";
import { ProductGrid } from "@/components/catalog/product-grid";
import { toKobo } from "@/shared/types/money";
import { formatNaira } from "@/shared/lib/format-naira";

const availableSizes: readonly GarmentSize[] = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
];

function FilterFields({
  products,
  idPrefix,
  category,
  setCategory,
  selectedSizes,
  toggleSize,
  maxPrice,
  setMaxPrice,
  inStockOnly,
  setInStockOnly,
}: {
  products: readonly Product[];
  idPrefix: string;
  category: string;
  setCategory: (value: string) => void;
  selectedSizes: readonly GarmentSize[];
  toggleSize: (size: GarmentSize) => void;
  maxPrice: number;
  setMaxPrice: (value: number) => void;
  inStockOnly: boolean;
  setInStockOnly: (value: boolean) => void;
}) {
  const categories = [...new Set(products.map((product) => product.category))];

  return (
    <div className="space-y-7">
      <div>
        <label
          htmlFor={`${idPrefix}-shop-category`}
          className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em]"
        >
          Category
        </label>
        <select
          id={`${idPrefix}-shop-category`}
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="min-h-11 w-full border border-ink/25 bg-surface px-3 text-sm"
        >
          <option value="all">All categories</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="mb-3 text-xs font-semibold uppercase tracking-[0.1em]">
          Size
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {availableSizes.map((size) => (
            <label
              key={size}
              className="flex min-h-10 items-center gap-2 border border-ink/20 px-2 text-xs"
            >
              <input
                type="checkbox"
                checked={selectedSizes.includes(size)}
                onChange={() => toggleSize(size)}
                className="accent-accent"
              />
              {size}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label
          htmlFor={`${idPrefix}-shop-price`}
          className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.1em]"
        >
          <span>Price up to</span>
          <span className="font-mono normal-case tracking-normal">
            {formatNaira(toKobo(maxPrice * 100))}
          </span>
        </label>
        <input
          id={`${idPrefix}-shop-price`}
          type="range"
          min={0}
          max={200000}
          step={1000}
          value={maxPrice}
          onChange={(event) => setMaxPrice(Number(event.target.value))}
          className="w-full accent-accent"
        />
        <div className="flex justify-between font-mono text-[10px] text-ink/60">
          <span>₦0</span>
          <span>₦200,000</span>
        </div>
      </div>

      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(event) => setInStockOnly(event.target.checked)}
          className="size-4 accent-accent"
        />
        In stock only
      </label>
    </div>
  );
}

export function ShopExperience({
  products,
  initialCategory = "all",
}: {
  products: readonly Product[];
  initialCategory?: string;
}) {
  const [category, setCategory] = useState(initialCategory);
  const [selectedSizes, setSelectedSizes] = useState<GarmentSize[]>([]);
  const [maxPrice, setMaxPrice] = useState(200000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState("featured");
  const [view, setView] = useState<"grid" | "lookbook">("grid");

  function toggleSize(size: GarmentSize) {
    setSelectedSizes((current) =>
      current.includes(size)
        ? current.filter((value) => value !== size)
        : [...current, size],
    );
  }

  const filteredProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const hasStock = Object.values(product.stockBySize).some(
        (stock) => stock !== undefined && stock > 0,
      );
      const matchesSize =
        selectedSizes.length === 0 ||
        selectedSizes.some((size) => (product.stockBySize[size] ?? 0) > 0);

      return (
        (category === "all" || product.category === category) &&
        product.priceKobo <= maxPrice * 100 &&
        (!inStockOnly || hasStock) &&
        matchesSize
      );
    });

    return filtered.sort((a, b) => {
      if (sort === "price-low") return a.priceKobo - b.priceKobo;
      if (sort === "price-high") return b.priceKobo - a.priceKobo;
      if (sort === "name") return a.name.localeCompare(b.name);
      return 0;
    });
  }, [category, inStockOnly, maxPrice, products, selectedSizes, sort]);

  function clearFilters() {
    setCategory("all");
    setSelectedSizes([]);
    setMaxPrice(200000);
    setInStockOnly(false);
  }

  const filters = {
    products,
    category,
    setCategory,
    selectedSizes,
    toggleSize,
    maxPrice,
    setMaxPrice,
    inStockOnly,
    setInStockOnly,
  };

  return (
    <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[230px_1fr] lg:gap-12 lg:px-10 lg:py-12">
      <aside className="border-b border-ink/20 pb-5 lg:sticky lg:top-24 lg:self-start lg:border-b-0 lg:border-r lg:pb-0 lg:pr-7">
        <details className="border-y border-ink/20 py-3 lg:hidden">
          <summary className="min-h-9 cursor-pointer font-semibold">
            Filters
          </summary>
          <div className="pt-4">
            <FilterFields {...filters} idPrefix="mobile" />
          </div>
        </details>
        <div className="hidden lg:block">
          <h2 className="mb-6 font-display text-2xl font-bold uppercase text-accent">
            Filter by
          </h2>
          <FilterFields {...filters} idPrefix="desktop" />
        </div>
      </aside>

      <section aria-label="Shop products">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-ink/20 pb-4">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent">
            {filteredProducts.length}{" "}
            {filteredProducts.length === 1 ? "STYLE" : "STYLES"}
          </p>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs uppercase tracking-[0.08em]">
              Sort
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="min-h-10 border border-ink/25 bg-surface px-2 text-ink"
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="name">Name</option>
              </select>
            </label>
            <div className="hidden items-center border-l border-ink/20 pl-4 sm:flex">
              <button
                type="button"
                aria-pressed={view === "grid"}
                onClick={() => setView("grid")}
                className="min-h-10 px-3 text-xs uppercase tracking-[0.1em] underline-offset-4 aria-pressed:bg-accent aria-pressed:text-[#111311]"
              >
                Grid
              </button>
              <button
                type="button"
                aria-pressed={view === "lookbook"}
                onClick={() => setView("lookbook")}
                className="min-h-10 px-3 text-xs uppercase tracking-[0.1em] underline-offset-4 aria-pressed:bg-accent aria-pressed:text-[#111311]"
              >
                Lookbook
              </button>
            </div>
          </div>
        </div>

        <div className="mb-6 flex items-center justify-between sm:hidden">
          <button
            type="button"
            aria-pressed={view === "grid"}
            onClick={() => setView("grid")}
            className="min-h-10 px-2 text-xs uppercase tracking-[0.1em] underline-offset-4 aria-pressed:bg-accent aria-pressed:text-[#111311] aria-pressed:underline"
          >
            Grid
          </button>
          <button
            type="button"
            aria-pressed={view === "lookbook"}
            onClick={() => setView("lookbook")}
            className="min-h-10 px-2 text-xs uppercase tracking-[0.1em] underline-offset-4 aria-pressed:bg-accent aria-pressed:text-[#111311] aria-pressed:underline"
          >
            Lookbook
          </button>
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-10 text-xs underline underline-offset-4"
          >
            Clear filters
          </button>
        </div>

        <ProductGrid products={filteredProducts} layout={view} />
      </section>
    </div>
  );
}
