import Image from "next/image";
import Link from "next/link";
import { FooterNewsletterForm } from "@/components/newsletter/footer-newsletter-form";
import { ProductCard } from "@/components/catalog/product-card";
import { GlitchText } from "@/components/marketing/glitch-text";
import { MarketingBanners } from "@/components/marketing/marketing-banners";
import { LookbookCarousel } from "@/features/catalog/components/lookbook-carousel";
import { ProductOrbit } from "@/features/catalog/components/product-orbit";
import { listPublishedBanners } from "@/server/marketing-banners";
import {
  catalogService,
  prepareCatalogRequest,
} from "@/features/catalog/services/catalog-service";

export default async function Home() {
  await prepareCatalogRequest();
  const [products, banners] = await Promise.all([
    catalogService.listProducts(),
    listPublishedBanners(),
  ]);
  const homeOrbitProducts = products
    .filter((product) => product.showInHomeOrbit)
    .slice(0, 4);
  const featuredProducts = products
    .filter((product) => product.showInHomeArrivals)
    .slice(0, 4);
  const featuredPositions = [
    "lg:col-span-7",
    "lg:col-span-5 lg:mt-24",
    "lg:col-span-5 lg:col-start-3",
    "lg:col-span-6 lg:col-start-7 lg:mt-16",
  ];
  const heroProduct = homeOrbitProducts[0] ?? products[0];
  const categoryImage = products[1] ?? heroProduct;
  const newsletterImage = products[3] ?? heroProduct;
  const categories = [...new Set(products.map((product) => product.category))];
  const lookbookImages = products
    .filter((product) => product.imageUrls[0])
    .slice(0, 3)
    .map((product) => ({
      src: product.imageUrls[0],
      alt: `${product.name} from Drop ${String(product.dropNumber).padStart(3, "0")}`,
    }));
  const fitProduct = products[4] ?? products[0];
  const secondFitProduct = products[2] ?? products[1];

  return (
    <div>
      <section className="overflow-hidden border-b border-ink/15 bg-surface text-ink">
        <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-[1440px] items-center gap-2 px-4 pb-10 pt-6 sm:px-6 md:grid-cols-[0.9fr_1.1fr] md:gap-0 md:px-10 md:py-12">
          <div className="relative z-10 md:order-1">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.18em] text-accent sm:text-xs">
              {heroProduct
                ? `DROP ${String(heroProduct.dropNumber).padStart(3, "0")}`
                : "THE NEXT DROP"}
            </p>
            <h1 className="font-display text-[4.25rem] font-black uppercase leading-[0.78] tracking-[-0.065em] sm:text-8xl lg:text-[9.5rem]">
              <GlitchText className="hero-glitch" text={"CULTURE\nIN MOTION."}>
                <span className="block">CULTURE</span>
                <span className="type-outline-accent block">IN MOTION.</span>
              </GlitchText>
            </h1>
            <p className="mt-5 max-w-md text-sm leading-6 text-ink/75 sm:mt-6 sm:text-base">
              {heroProduct
                ? "Independent Nigerian streetwear made for the energy that follows you home."
                : "The next collection is being prepared."}
            </p>
            <Link
              href="/shop"
              className="mt-7 inline-flex min-h-12 items-center justify-center border border-accent bg-surface px-6 text-xs font-bold uppercase tracking-[0.1em] text-accent transition-colors hover:bg-accent hover:text-[#111311] active:translate-y-px"
            >
              Shop the drop
            </Link>
          </div>
          <div className="min-w-0 md:order-2">
            <ProductOrbit products={homeOrbitProducts} />
          </div>
        </div>
      </section>

      <MarketingBanners banners={banners} />

      <section className="overflow-hidden bg-surface py-12 sm:py-16">
        <div className="mb-6 flex items-end justify-between px-4 sm:px-6 lg:px-10">
          <h2 className="font-display text-3xl font-bold uppercase sm:text-4xl">
            <GlitchText text="CURRENT UNIFORM">
              Current uniform
            </GlitchText>
          </h2>
          <span className="font-mono text-xs text-accent">
            {heroProduct
              ? `DROP ${String(heroProduct.dropNumber).padStart(3, "0")}`
              : "CURRENT DROP"}
          </span>
        </div>
        <LookbookCarousel slides={lookbookImages} />
      </section>

      {categoryImage?.imageUrls[0] && categories.length > 0 && (
        <section className="mx-auto grid max-w-[1440px] gap-8 px-4 py-14 sm:px-6 md:grid-cols-[0.85fr_1.15fr] md:items-center md:gap-12 lg:px-10 lg:py-20">
          <div className="relative aspect-[4/5] overflow-hidden bg-surface md:aspect-[4/5]">
            <Image
              src={categoryImage.imageUrls[0]}
              alt={`${categoryImage.name}, from the current collection`}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 42vw"
              className="object-cover"
            />
          </div>
          <div>
            <h2 className="max-w-xl font-display text-4xl font-black uppercase leading-[0.9] tracking-[-0.05em] sm:text-6xl">
              Find your
              <br />
              next uniform.
            </h2>
            <nav aria-label="Shop by category" className="mt-8">
              {categories.map((category) => {
                const count = products.filter(
                  (product) => product.category === category,
                ).length;
                return (
                  <Link
                    key={category}
                    href={`/shop?category=${encodeURIComponent(category)}`}
                    className="group flex min-h-16 items-center justify-between border-b border-ink/20 py-3 transition-colors hover:text-accent"
                  >
                    <span className="font-display text-3xl font-bold uppercase leading-none tracking-[-0.035em] sm:text-4xl">
                      {category}
                    </span>
                    <span className="flex items-center gap-4 font-mono text-[10px] text-ink/60 group-hover:text-accent">
                      {count} {count === 1 ? "piece" : "pieces"}
                      <span aria-hidden="true" className="text-lg text-accent">
                        +
                      </span>
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </section>
      )}

      <section
        id="new-arrivals"
        className="bg-surface px-4 py-12 sm:px-6 sm:py-16 lg:px-10"
      >
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-7 flex items-end justify-between border-b border-ink/20 pb-4">
            <h2 className="font-display text-4xl font-bold uppercase sm:text-5xl">
              <GlitchText text="NEW ARRIVALS">
                New arrivals
              </GlitchText>
            </h2>
            <Link
              href="/shop"
              className="hidden min-h-11 items-center text-xs font-semibold uppercase tracking-[0.12em] text-accent underline-offset-4 hover:underline sm:inline-flex"
            >
              Shop all
            </Link>
          </div>
          <div className="grid gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-12 lg:items-start lg:gap-x-6">
            {featuredProducts.map((product, index) => (
              <div
                key={product.id}
                className={featuredPositions[index] ?? ""}
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
          <Link
            href="/shop"
            className="mt-8 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 sm:hidden"
          >
            Shop all
          </Link>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-7">
            <h2 className="font-display text-4xl font-bold uppercase sm:text-5xl">
              Wear the full look
            </h2>
          </div>
          {fitProduct?.imageUrls[0] ? (
            <div className="relative aspect-[4/5] overflow-hidden bg-ink/5 md:aspect-[16/8]">
              <Image
                src={fitProduct.imageUrls[0]}
                alt={`A styled look featuring ${fitProduct.name}`}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 1400px"
                className="object-cover"
              />
              <Link
                href={`/product/${fitProduct.slug}`}
                aria-label={`View ${fitProduct.name}`}
                className="absolute left-[27%] top-[43%] grid size-11 place-items-center border border-[#111311] bg-accent font-mono text-lg text-[#111311] transition-transform hover:scale-105"
              >
                +
              </Link>
              {secondFitProduct && secondFitProduct.id !== fitProduct.id && (
                <Link
                  href={`/product/${secondFitProduct.slug}`}
                  aria-label={`View ${secondFitProduct.name}`}
                  className="absolute left-[65%] top-[66%] grid size-11 place-items-center border border-[#111311] bg-accent font-mono text-lg text-[#111311] transition-transform hover:scale-105"
                >
                  +
                </Link>
              )}
            </div>
          ) : (
            <p className="border-y border-ink/20 py-8 text-sm text-ink/70">
              The lookbook will be updated when the next collection is ready.
            </p>
          )}
          {fitProduct && (
            <p className="mt-3 text-xs text-ink/65">
              Select a marker to view the pieces in this look.
            </p>
          )}
        </div>
      </section>

      <section className="relative isolate overflow-hidden border-y border-ink/20 bg-surface text-ink">
        {newsletterImage?.imageUrls[0] && (
          <Image
            src={newsletterImage.imageUrls[0]}
            alt=""
            fill
            unoptimized
            sizes="100vw"
            className="absolute inset-0 -z-20 object-cover object-[center_38%]"
          />
        )}
        <div className="absolute inset-0 -z-10 bg-[#111311]/75" aria-hidden="true" />
        <div className="mx-auto grid min-h-[440px] max-w-[1440px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1fr_0.75fr] md:items-end lg:px-10 lg:py-16">
          <div>
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.16em] text-accent">
              Get the next drop first
            </p>
            <h2 className="max-w-2xl font-display text-5xl font-black uppercase leading-[0.9] tracking-[-0.04em] sm:text-7xl">
              Be first
              <br />
              in the city.
            </h2>
          </div>
          <div className="border border-ink/20 bg-[#181a18]/90 p-5 sm:p-7">
            <p className="max-w-md text-sm leading-6 text-ink/80">
              New releases, restocks and early access. Straight to your inbox.
            </p>
            <FooterNewsletterForm idPrefix="home" />
          </div>
        </div>
      </section>
    </div>
  );
}
