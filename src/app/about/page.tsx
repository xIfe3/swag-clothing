import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { GlitchText } from "@/components/marketing/glitch-text";
import {
  catalogService,
  prepareCatalogRequest,
} from "@/features/catalog/services/catalog-service";
import { getStoreSettings } from "@/server/store-settings";

export const metadata: Metadata = {
  title: "About",
  description: "The story, point of view, and numbered archive behind SWAG.",
};

async function AboutStory() {
  await prepareCatalogRequest();
  const [products, settings] = await Promise.all([
    catalogService.listProducts(),
    process.env.DATABASE_URL
      ? (await connection(), getStoreSettings())
      : Promise.resolve(null),
  ]);
  const heroProduct = products.find((product) => product.imageUrls[0]);
  const storyProducts = products
    .filter((product) => product.imageUrls[0] && product.id !== heroProduct?.id)
    .slice(0, 2);
  const brandStory = settings?.profile.brandStory;
  const heroImage =
    heroProduct?.imageUrls[0] ??
    "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1400&q=85";

  return (
    <>
      <section className="overflow-hidden border-b border-ink/15 bg-surface">
        <div className="mx-auto max-w-[1440px] px-4 pb-12 pt-9 sm:px-6 sm:pb-16 md:px-10 md:pt-12">
          <div className="grid gap-7 border-b border-ink/20 pb-8 md:grid-cols-[1fr_0.55fr] md:items-end md:gap-12 md:pb-10">
            <div>
              <p className="mb-4 font-mono text-xs uppercase tracking-[0.16em] text-accent">
                About SWAG
              </p>
              <h1 className="font-display text-[3.6rem] font-black uppercase leading-[0.78] tracking-[-0.055em] sm:text-7xl lg:text-8xl">
                <GlitchText
                  className="about-glitch"
                  text={"THE LABEL\nBEHIND\nTHE DROPS."}
                >
                  <span className="block">THE LABEL</span>
                  <span className="block">BEHIND</span>
                  <span className="type-outline-accent block">THE DROPS.</span>
                </GlitchText>
              </h1>
            </div>
            <p className="max-w-md pb-1 text-sm leading-7 text-ink/75 sm:text-base">
              An independent Nigerian streetwear label, building a changing
              archive through considered fits, useful silhouettes, and original
              graphics.
            </p>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-[1.35fr_0.65fr] md:items-center md:gap-12">
            <figure className="about-hero-frame relative aspect-[4/3] overflow-hidden bg-ink/10 md:aspect-[1.3/1]">
              <Image
                src={heroImage}
                alt={
                  heroProduct
                    ? `${heroProduct.name} from the SWAG collection`
                    : "Streetwear styling in a city setting"
                }
                fill
                priority
                unoptimized
                sizes="(max-width: 768px) 100vw, 65vw"
                className="about-hero-image object-cover"
              />
            </figure>

            {heroProduct && (
              <article className="about-hang-tag relative border border-ink/35 px-5 pb-6 pt-10 sm:px-7">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                  Garment record
                </p>
                <p className="mt-7 font-mono text-xs uppercase">
                  Drop {String(heroProduct.dropNumber).padStart(3, "0")}
                </p>
                <h2 className="mt-2 font-display text-4xl font-black uppercase leading-none sm:text-5xl">
                  {heroProduct.dropName}
                </h2>
                <dl className="mt-7 grid gap-3 border-t border-ink/20 pt-5 text-xs">
                  <div className="grid grid-cols-[5.5rem_1fr] gap-3">
                    <dt className="font-mono uppercase text-ink/60">Piece</dt>
                    <dd>{heroProduct.name}</dd>
                  </div>
                  <div className="grid grid-cols-[5.5rem_1fr] gap-3">
                    <dt className="font-mono uppercase text-ink/60">Fit</dt>
                    <dd>{heroProduct.fit}</dd>
                  </div>
                  <div className="grid grid-cols-[5.5rem_1fr] gap-3">
                    <dt className="font-mono uppercase text-ink/60">Material</dt>
                    <dd>{heroProduct.material}</dd>
                  </div>
                  <div className="grid grid-cols-[5.5rem_1fr] gap-3">
                    <dt className="font-mono uppercase text-ink/60">SKU</dt>
                    <dd className="font-mono">{heroProduct.sku}</dd>
                  </div>
                </dl>
              </article>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] gap-6 px-4 py-14 sm:px-6 md:grid-cols-[0.7fr_1.3fr] md:items-start md:gap-14 md:py-20 lg:px-10">
        <h2 className="font-display text-3xl font-black uppercase leading-[0.9] tracking-[-0.035em] sm:text-5xl">
          <GlitchText text="WHY WE MAKE IT THIS WAY">
            Why we make it this way
          </GlitchText>
        </h2>
        <p className="max-w-3xl text-sm leading-7 text-ink/75 sm:text-base sm:leading-8">
          {brandStory ||
            "Each numbered release is a small study in everyday streetwear. We bring together considered fits, useful silhouettes, durable materials, and original graphics, then leave room for you to make each piece your own."}
        </p>
      </section>

      {storyProducts.length > 0 && (
        <section
          aria-label="Pieces from the SWAG archive"
          className="mx-auto grid max-w-[1440px] grid-cols-[1.15fr_0.85fr] items-start gap-4 px-4 pb-16 sm:gap-6 sm:px-6 md:px-10 md:pb-24"
        >
          {storyProducts.map((product, index) => (
            <figure
              key={product.id}
              className={`group min-w-0 ${index === 1 ? "mt-12 sm:mt-20" : ""}`}
            >
              <div
                className={`relative overflow-hidden bg-surface ${
                  index === 0 ? "aspect-[4/5]" : "aspect-[3/4]"
                }`}
              >
                <Image
                  src={product.imageUrls[0]}
                  alt={`${product.name}, from the SWAG archive`}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 58vw, 34vw"
                  className="about-story-image object-cover"
                />
              </div>
              <figcaption className="mt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-ink/65 sm:text-xs">
                {product.name} / Drop{" "}
                {String(product.dropNumber).padStart(3, "0")}
              </figcaption>
            </figure>
          ))}
        </section>
      )}
    </>
  );
}

export default function AboutPage() {
  return (
    <Suspense
      fallback={
        <section
          aria-busy="true"
          className="mx-auto min-h-[50dvh] max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10"
        >
          <p role="status">Loading the store story...</p>
        </section>
      }
    >
      <AboutStory />
    </Suspense>
  );
}
