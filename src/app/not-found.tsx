import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[55dvh] max-w-[1440px] flex-col justify-center px-4 py-14 sm:px-6 lg:px-10">
      <p className="font-mono text-xs">404 / NOT FOUND</p>
      <h1 className="mt-3 max-w-3xl font-display text-6xl font-black uppercase leading-[0.85] sm:text-8xl">
        This page missed the drop.
      </h1>
      <p className="mt-5 max-w-lg text-sm leading-6 text-ink/70">
        The link may be old, or the page may have moved.
      </p>
      <Link
        href="/"
        className="mt-7 inline-flex min-h-12 w-fit items-center bg-ink px-5 text-sm font-semibold text-paper hover:bg-accent hover:text-ink"
      >
        Back to home
      </Link>
    </section>
  );
}
