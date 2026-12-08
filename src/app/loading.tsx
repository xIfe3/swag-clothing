export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14"
    >
      <span className="sr-only">Loading page content</span>
      <div className="h-12 w-2/3 animate-pulse bg-ink/10 sm:w-1/2" />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="aspect-[4/5] animate-pulse bg-ink/10"
          />
        ))}
      </div>
    </div>
  );
}
