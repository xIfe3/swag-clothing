export function PageHeading({
  label,
  title,
  description,
}: {
  label?: string;
  title: string;
  description?: string;
}) {
  return (
    <header className="border-b border-ink/20 bg-surface/50 px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
      <div className="mx-auto max-w-[1440px]">
        {label && (
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.16em] text-accent">
            {label}
          </p>
        )}
        <h1 className="max-w-5xl font-display text-5xl font-black uppercase leading-[0.86] tracking-[-0.055em] sm:text-7xl lg:text-8xl">
          {title}
        </h1>
        {description && (
          <p className="mt-5 max-w-2xl text-sm leading-6 text-ink/75 sm:text-base">
            {description}
          </p>
        )}
      </div>
    </header>
  );
}
