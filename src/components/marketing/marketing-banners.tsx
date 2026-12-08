import Image from "next/image";
import type { MarketingBanner } from "@/shared/types/marketing-banner";

function isExternalUrl(value: string) {
  return value.startsWith("https://");
}

export function MarketingBanners({
  banners,
}: {
  banners: readonly MarketingBanner[];
}) {
  if (banners.length === 0) return null;

  return (
    <section className="px-4 py-10 sm:px-6 sm:py-14 lg:px-10" aria-label="Store promotions">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-3 md:grid-cols-12 md:gap-5">
        {banners.map((banner, index) => {
          const span = index % 3 === 0 ? "md:col-span-7" : index % 3 === 1 ? "md:col-span-5" : "md:col-span-12";
          const aspect = index % 3 === 0 ? "aspect-[4/3]" : index % 3 === 1 ? "aspect-[4/5]" : "aspect-[2.4/1]";
          const external = isExternalUrl(banner.linkUrl);

          return (
            <article
              key={banner.id}
              className={`relative isolate overflow-hidden border border-ink/15 bg-accent text-[#111311] ${span} ${aspect}`}
            >
              {banner.imageUrl && (
                <>
                  <Image
                    src={banner.imageUrl}
                    alt=""
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 70vw"
                    className="absolute inset-0 -z-20 object-cover"
                  />
                  <div className="absolute inset-0 -z-10 bg-surface/55" />
                </>
              )}
              <div className={`flex h-full flex-col items-start justify-end p-5 sm:p-8 ${banner.imageUrl ? "text-paper" : "text-[#111311]"}`}>
                <h2 className="max-w-3xl font-display text-3xl font-black uppercase leading-[0.92] sm:text-5xl">
                  {banner.title}
                </h2>
                {banner.body && (
                  <p className="mt-3 max-w-xl text-sm leading-6">
                    {banner.body}
                  </p>
                )}
                <a
                  href={banner.linkUrl}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noreferrer" : undefined}
                  className={`mt-5 inline-flex min-h-11 items-center px-5 text-sm font-semibold ${
                    banner.imageUrl
                      ? "bg-[#f3f2ed] text-[#111311] hover:bg-accent"
                      : "bg-surface text-accent hover:bg-[#111311] hover:text-accent"
                  }`}
                >
                  {banner.linkLabel}
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
