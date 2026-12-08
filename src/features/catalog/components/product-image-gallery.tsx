"use client";

import Image from "next/image";
import {
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

export function ProductImageGallery({
  name,
  images,
}: {
  name: string;
  images: readonly string[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const pointerStartX = useRef<number | null>(null);
  const selectedIndex = images.length
    ? Math.min(activeIndex, images.length - 1)
    : 0;

  function showPrevious() {
    setActiveIndex((index) => (index - 1 + images.length) % images.length);
  }

  function showNext() {
    setActiveIndex((index) => (index + 1) % images.length);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (images.length < 2) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showNext();
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" || images.length < 2) return;
    pointerStartX.current = event.clientX;
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const startX = pointerStartX.current;
    pointerStartX.current = null;
    if (startX === null || images.length < 2) return;

    const distance = event.clientX - startX;
    if (Math.abs(distance) < 48) return;
    setActiveIndex((index) =>
      distance < 0
        ? (index + 1) % images.length
        : (index - 1 + images.length) % images.length,
    );
  }

  return (
    <section
      role="region"
      aria-label={`${name} product images`}
      className="mx-auto w-full max-w-[33rem] min-w-0"
    >
      <div className="grid grid-cols-[3rem_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-4">
        {images.length > 1 && (
          <div
            role="group"
            aria-label="Choose a product image"
            className="flex flex-col gap-2"
          >
            {images.map((image, index) => (
              <button
                key={`${image}-thumbnail-${index}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Show image ${index + 1} of ${name}`}
                aria-pressed={index === selectedIndex}
                className="min-w-0 text-left focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
              >
                <span
                  className={`relative block aspect-[4/5] overflow-hidden border bg-surface ${
                    index === selectedIndex
                      ? "border-accent"
                      : "border-ink/25"
                  }`}
                >
                  <Image
                    src={image}
                    alt=""
                    fill
                    unoptimized
                    sizes="(max-width: 639px) 48px, 56px"
                    className="object-cover"
                  />
                </span>
                <span
                  className={`mt-1 block text-center font-mono text-[10px] ${
                    index === selectedIndex ? "text-accent" : "text-ink/65"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
              </button>
            ))}
          </div>
        )}

        {images.length > 0 ? (
          <div
            role="group"
            aria-label={`${name}, image ${selectedIndex + 1} of ${images.length}`}
            aria-roledescription="image gallery"
            tabIndex={images.length > 1 ? 0 : -1}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              pointerStartX.current = null;
            }}
            className="min-w-0 touch-pan-y outline-none focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-4"
          >
            <figure className="relative mx-auto aspect-[4/5] w-full max-w-[12rem] overflow-hidden bg-surface sm:max-w-[18rem] lg:max-w-[24rem]">
              <Image
                key={images[selectedIndex]}
                src={images[selectedIndex]}
                alt={`${name}, ${selectedIndex === 0 ? "front" : `view ${selectedIndex + 1}`}`}
                fill
                priority={selectedIndex === 0}
                unoptimized
                sizes="(max-width: 639px) 12rem, (max-width: 1023px) 16rem, 22rem"
                className="object-contain"
              />
            </figure>
          </div>
        ) : (
          <div className="relative mx-auto grid aspect-[4/5] w-full max-w-[12rem] place-items-center bg-surface px-2 text-center font-sans text-sm text-ink/75 sm:max-w-[18rem] lg:max-w-[24rem]">
            Product image unavailable
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {images.length > 0
          ? `Image ${selectedIndex + 1} of ${images.length}`
          : "No product images available"}
      </p>
    </section>
  );
}
