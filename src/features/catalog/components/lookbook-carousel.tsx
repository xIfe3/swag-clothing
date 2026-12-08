"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";

type LookbookSlide = {
  src: string;
  alt: string;
};

export function LookbookCarousel({
  slides,
}: {
  slides: readonly LookbookSlide[];
}) {
  const options = useMemo(
    () => ({ align: "start" as const, loop: slides.length > 1 }),
    [slides.length],
  );
  const [emblaRef, emblaApi] = useEmblaCarousel(options);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  const [isPointerDown, setIsPointerDown] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const scrollNext = useCallback(
    (jump = prefersReducedMotion) => {
      if (!emblaApi) return;
      if (emblaApi.canScrollNext()) {
        emblaApi.scrollNext(jump);
      } else {
        emblaApi.scrollTo(0, jump);
      }
    },
    [emblaApi, prefersReducedMotion],
  );
  const scrollPrevious = useCallback(
    (jump = prefersReducedMotion) => {
      if (!emblaApi) return;
      if (emblaApi.canScrollPrev()) {
        emblaApi.scrollPrev(jump);
      } else {
        emblaApi.scrollTo(emblaApi.scrollSnapList().length - 1, jump);
      }
    },
    [emblaApi, prefersReducedMotion],
  );

  useEffect(() => {
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const updateMotionPreference = () =>
      setPrefersReducedMotion(motionPreference.matches);

    updateMotionPreference();
    motionPreference.addEventListener("change", updateMotionPreference);
    return () =>
      motionPreference.removeEventListener("change", updateMotionPreference);
  }, []);

  useEffect(() => {
    if (!emblaApi) return;

    const updateActiveIndex = () =>
      setActiveIndex(emblaApi.selectedScrollSnap());

    updateActiveIndex();
    emblaApi.on("select", updateActiveIndex);
    return () => {
      emblaApi.off("select", updateActiveIndex);
    };
  }, [emblaApi]);

  useEffect(() => {
    if (
      !emblaApi ||
      isFocused ||
      isPointerDown ||
      prefersReducedMotion ||
      slides.length < 2
    ) {
      return;
    }

    const timer = window.setInterval(() => scrollNext(), 4600);
    return () => window.clearInterval(timer);
  }, [
    emblaApi,
    isFocused,
    isPointerDown,
    prefersReducedMotion,
    scrollNext,
    slides.length,
  ]);

  if (slides.length === 0) {
    return (
      <p className="px-4 text-sm text-ink/70 sm:px-6 lg:px-10">
        Lookbook images will appear with the next collection.
      </p>
    );
  }

  return (
    <div
      role="region"
      aria-label="Current drop lookbook"
      aria-roledescription="carousel"
      className="space-y-4"
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (
          nextTarget instanceof Node &&
          event.currentTarget.contains(nextTarget)
        ) {
          return;
        }
        setIsFocused(false);
      }}
    >
      <div
        ref={emblaRef}
        className="overflow-hidden px-4 sm:px-6 lg:px-10"
        onPointerDown={() => setIsPointerDown(true)}
        onPointerUp={() => setIsPointerDown(false)}
        onPointerCancel={() => setIsPointerDown(false)}
        aria-live="off"
      >
        <div className="-ml-3 flex touch-pan-y">
          {slides.map((slide, index) => (
            <div
              key={`${slide.src}-${index}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`Look ${index + 1} of ${slides.length}`}
              className="min-w-0 flex-[0_0_56%] pl-3 sm:flex-[0_0_52%]"
            >
              <Link
                href="/shop"
                aria-label={`Shop current drop, look ${index + 1}`}
                className="relative block aspect-[4/5] overflow-hidden bg-ink/5"
              >
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 52vw, (max-width: 1023px) 36vw, 33vw"
                  className="object-cover"
                />
              </Link>
            </div>
          ))}
        </div>
      </div>

      {slides.length > 1 && (
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollPrevious()}
              aria-label="Previous lookbook image"
              className="grid size-10 place-items-center border border-ink/25 font-mono text-lg transition-colors hover:border-accent hover:text-accent active:scale-[0.97]"
            >
              <span aria-hidden="true">←</span>
            </button>
            <span className="min-w-12 text-center font-mono text-[10px] text-ink/65">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(slides.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => scrollNext()}
              aria-label="Next lookbook image"
              className="grid size-10 place-items-center border border-ink/25 font-mono text-lg transition-colors hover:border-accent hover:text-accent active:scale-[0.97]"
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <div
            role="group"
            aria-label="Choose lookbook image"
            className="flex items-center gap-1"
          >
            {slides.map((slide, index) => (
              <button
                key={`${slide.src}-indicator-${index}`}
                type="button"
                onClick={() => emblaApi?.scrollTo(index, prefersReducedMotion)}
                aria-label={`Show lookbook image ${index + 1}`}
                aria-pressed={index === activeIndex}
                className="grid size-8 place-items-center"
              >
                <span
                  aria-hidden="true"
                  className={`h-1 w-5 transition-colors ${
                    index === activeIndex ? "bg-accent" : "bg-ink/30"
                  }`}
                />
              </button>
            ))}
          </div>

        </div>
      )}
    </div>
  );
}
