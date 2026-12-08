"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent,
} from "react";
import type { Product } from "@/features/catalog/types";

const ORBIT_ROTATION_DURATION = 36_000;
const DRAG_DEGREES_PER_PIXEL = 0.45;
const DRAG_THRESHOLD = 6;

type OrbitCardStyle = CSSProperties & { "--orbit-angle": string };
type OrbitRingStyle = CSSProperties & { "--orbit-start-angle": string };

function normalizeAngle(angle: number) {
  return ((angle % 360) + 360) % 360;
}

function getActiveIndex(angle: number, productCount: number) {
  const degreesPerFace = 360 / productCount;
  return Math.round(normalizeAngle(angle) / degreesPerFace) % productCount;
}

export function ProductOrbit({ products }: { products: readonly Product[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [motionPreferenceReady, setMotionPreferenceReady] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const ringRef = useRef<HTMLDivElement>(null);
  const rotationAngleRef = useRef(0);
  const autoRotationStartRef = useRef(0);
  const autoRotationStartedAtRef = useRef(0);
  const pointerIdRef = useRef<number | null>(null);
  const pointerStartXRef = useRef(0);
  const pointerStartAngleRef = useRef(0);
  const hasDraggedRef = useRef(false);
  const suppressClickRef = useRef(false);
  const isAutoRotatingRef = useRef(false);
  const isFocusedRef = useRef(false);
  const orbitProducts = products
    .filter((product) => product.showInHomeOrbit && product.imageUrls[0])
    .slice(0, 4);
  const isAutoRotating =
    motionPreferenceReady &&
    !prefersReducedMotion &&
    !isFocused &&
    !isDragging &&
    orbitProducts.length > 1;

  useEffect(() => {
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const updateMotionPreference = () => {
      setPrefersReducedMotion(motionPreference.matches);
      setMotionPreferenceReady(true);
    };

    updateMotionPreference();
    motionPreference.addEventListener("change", updateMotionPreference);
    return () =>
      motionPreference.removeEventListener("change", updateMotionPreference);
  }, []);

  useEffect(() => {
    const ring = ringRef.current;
    if (!isAutoRotating || !ring) {
      isAutoRotatingRef.current = false;
      return;
    }

    const startingAngle = rotationAngleRef.current;
    const startedAt = performance.now();
    autoRotationStartRef.current = startingAngle;
    autoRotationStartedAtRef.current = startedAt;
    isAutoRotatingRef.current = true;
    ring.style.transform = "";

    const timer = window.setInterval(() => {
      if (!isAutoRotatingRef.current) return;
      const angle = normalizeAngle(
        startingAngle +
          ((performance.now() - startedAt) / ORBIT_ROTATION_DURATION) * 360,
      );
      const nextIndex = getActiveIndex(angle, orbitProducts.length);
      setActiveIndex((currentIndex) =>
        currentIndex === nextIndex ? currentIndex : nextIndex,
      );
    }, 120);

    return () => {
      isAutoRotatingRef.current = false;
      window.clearInterval(timer);
    };
  }, [isAutoRotating, orbitProducts.length]);

  function applyRotationAngle(angle: number, commit = false) {
    const normalizedAngle = normalizeAngle(angle);
    rotationAngleRef.current = normalizedAngle;
    if (ringRef.current) {
      ringRef.current.style.transform = `rotateY(-${normalizedAngle}deg)`;
    }
    setActiveIndex(getActiveIndex(normalizedAngle, orbitProducts.length));
    if (commit) setRotationAngle(normalizedAngle);
    return normalizedAngle;
  }

  function captureCurrentAngle() {
    let angle = rotationAngleRef.current;
    if (isAutoRotatingRef.current) {
      angle = normalizeAngle(
        autoRotationStartRef.current +
          ((performance.now() - autoRotationStartedAtRef.current) /
            ORBIT_ROTATION_DURATION) *
            360,
      );
    }
    isAutoRotatingRef.current = false;
    return applyRotationAngle(angle, true);
  }

  function handleFocus() {
    if (isFocusedRef.current) return;
    isFocusedRef.current = true;
    captureCurrentAngle();
    setIsFocused(true);
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    const nextTarget = event.relatedTarget;
    if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) {
      return;
    }
    isFocusedRef.current = false;
    setIsFocused(false);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (
      orbitProducts.length < 2 ||
      pointerIdRef.current !== null ||
      (event.pointerType === "mouse" && event.button !== 0)
    ) {
      return;
    }

    pointerIdRef.current = event.pointerId;
    pointerStartXRef.current = event.clientX;
    pointerStartAngleRef.current = captureCurrentAngle();
    hasDraggedRef.current = false;
    setIsDragging(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (pointerIdRef.current !== event.pointerId) return;

    const distance = event.clientX - pointerStartXRef.current;
    if (!hasDraggedRef.current && Math.abs(distance) < DRAG_THRESHOLD) return;
    if (!hasDraggedRef.current) {
      hasDraggedRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    event.preventDefault();
    applyRotationAngle(
      pointerStartAngleRef.current - distance * DRAG_DEGREES_PER_PIXEL,
    );
  }

  function finishPointer(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    if (pointerIdRef.current !== event.pointerId) return;

    const didDrag = hasDraggedRef.current;
    pointerIdRef.current = null;
    hasDraggedRef.current = false;
    setIsDragging(false);
    setRotationAngle(rotationAngleRef.current);

    if (didDrag && !cancelled) {
      const nextIndex = getActiveIndex(
        rotationAngleRef.current,
        orbitProducts.length,
      );
      setAnnouncement(
        `Showing ${orbitProducts[nextIndex].name}, product ${nextIndex + 1} of ${orbitProducts.length}.`,
      );
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
  }

  function handleClickCapture(event: ReactMouseEvent<HTMLDivElement>) {
    if (!suppressClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickRef.current = false;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (orbitProducts.length < 2) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextAngle =
      rotationAngleRef.current + direction * (360 / orbitProducts.length);
    const angle = applyRotationAngle(nextAngle, true);
    const nextIndex = getActiveIndex(angle, orbitProducts.length);
    setAnnouncement(
      `Showing ${orbitProducts[nextIndex].name}, product ${nextIndex + 1} of ${orbitProducts.length}.`,
    );
  }

  if (orbitProducts.length === 0) {
    return (
      <div className="grid min-h-64 place-items-center border-y border-ink/20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-ink/60">
          The next drop is in preparation
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div
        role="region"
        aria-label="Featured products. Drag to spin; use left and right arrow keys when focused."
        aria-roledescription="rotating product display"
        tabIndex={0}
        className="product-orbit product-orbit__stage relative"
        data-auto-rotating={isAutoRotating}
        data-dragging={isDragging}
        onFocusCapture={handleFocus}
        onBlurCapture={handleBlur}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={(event) => finishPointer(event, true)}
        onClickCapture={handleClickCapture}
        onKeyDown={handleKeyDown}
      >
        <div className="product-orbit__axis" aria-hidden="true" />
        <div
          ref={ringRef}
          className="product-orbit__ring"
          style={
            {
              "--orbit-start-angle": `${rotationAngle}deg`,
            } as OrbitRingStyle
          }
        >
          {orbitProducts.map((product, index) => (
            <Link
              href={`/product/${product.slug}`}
              key={product.id}
              aria-label={`View ${product.name}`}
              aria-hidden={index !== activeIndex}
              tabIndex={index === activeIndex ? 0 : -1}
              className="product-orbit__card border border-ink/20 bg-paper p-2"
              style={
                {
                  "--orbit-angle": `${(index * 360) / orbitProducts.length}deg`,
                } as OrbitCardStyle
              }
            >
              <div className="product-orbit__image">
                <Image
                  src={product.imageUrls[0]}
                  alt=""
                  fill
                  priority={index === activeIndex}
                  unoptimized
                  sizes="(max-width: 768px) 144px, 176px"
                  className="object-cover"
                />
              </div>
              <div className="pt-2">
                <p className="truncate font-mono text-[9px] uppercase tracking-[0.12em] text-accent">
                  DROP {String(product.dropNumber).padStart(3, "0")}
                </p>
                <p className="mt-1 truncate font-display text-base font-bold uppercase leading-none">
                  {product.name}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
      <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/55">
        {orbitProducts.length > 1
          ? "Drag to spin / Tap a product to shop"
          : "Tap to shop"}
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
    </div>
  );
}
