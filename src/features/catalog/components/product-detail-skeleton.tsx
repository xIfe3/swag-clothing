function SkeletonBlock({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-ink/10 ${className}`}
    />
  );
}

export function ProductDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading product details"
      aria-busy="true"
      className="pb-20 md:pb-0"
    >
      <span className="sr-only">Loading product details</span>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
        <SkeletonBlock className="h-3 w-28" />

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14">
          <div className="grid grid-cols-2 items-start gap-2 sm:gap-4">
            <SkeletonBlock className="col-span-2 aspect-[4/5] sm:aspect-[5/4]" />
            <SkeletonBlock className="aspect-[3/4]" />
            <SkeletonBlock className="aspect-[3/4]" />
          </div>

          <aside className="border border-ink/20 bg-surface p-5 lg:p-7">
            <SkeletonBlock className="h-3 w-32" />
            <div className="mt-4 flex items-start justify-between gap-4">
              <div className="flex-1 space-y-2">
                <SkeletonBlock className="h-10 w-full sm:h-14" />
                <SkeletonBlock className="h-10 w-3/4 sm:h-14" />
              </div>
              <SkeletonBlock className="size-11 shrink-0" />
            </div>
            <SkeletonBlock className="mt-5 h-6 w-32" />
            <div className="mt-5 space-y-2">
              <SkeletonBlock className="h-3 w-full" />
              <SkeletonBlock className="h-3 w-11/12" />
              <SkeletonBlock className="h-3 w-2/3" />
            </div>

            <div className="mt-8 border-y border-ink/20 py-5">
              <div className="flex items-center justify-between">
                <SkeletonBlock className="h-4 w-24" />
                <SkeletonBlock className="h-3 w-16" />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {Array.from({ length: 6 }, (_, index) => (
                  <SkeletonBlock key={index} className="h-12" />
                ))}
              </div>
              <SkeletonBlock className="mt-4 h-3 w-40" />
              <SkeletonBlock className="mt-4 hidden h-12 w-full md:block" />
            </div>

            <div className="mt-6 space-y-3">
              <SkeletonBlock className="h-3 w-full" />
              <SkeletonBlock className="h-3 w-5/6" />
              <SkeletonBlock className="h-3 w-2/3" />
            </div>
            <SkeletonBlock className="mt-7 h-12 w-full" />
            <div className="mt-6 border-t border-ink/20 py-4">
              <SkeletonBlock className="h-3 w-28" />
              <SkeletonBlock className="mt-3 h-3 w-20" />
            </div>
          </aside>
        </div>
      </div>

      <section
        aria-hidden="true"
        className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10"
      >
        <div className="mb-6 border-b border-ink/20 pb-4">
          <SkeletonBlock className="h-9 w-56 sm:h-10 sm:w-72" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-7">
          <SkeletonBlock className="aspect-[4/5]" />
          <SkeletonBlock className="aspect-[4/5]" />
          <SkeletonBlock className="hidden aspect-[4/5] md:block" />
        </div>
      </section>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 flex items-center justify-between gap-4 border-t border-accent/50 bg-surface px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="min-w-0 flex-1 space-y-2">
          <SkeletonBlock className="h-3 w-32" />
          <SkeletonBlock className="h-3 w-20" />
        </div>
        <SkeletonBlock className="h-11 w-32 shrink-0" />
      </div>
    </div>
  );
}
