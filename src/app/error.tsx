"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto flex min-h-[55dvh] max-w-[900px] flex-col justify-center px-4 py-14 sm:px-6">
      <p className="font-mono text-xs">STORE / ERROR</p>
      <h1 className="mt-3 font-display text-5xl font-black uppercase sm:text-7xl">
        We hit a snag.
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-6 text-ink/70">
        This page could not load. Try again, or head back to the shop.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-7 min-h-12 w-fit bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink"
      >
        Try again
      </button>
    </section>
  );
}
