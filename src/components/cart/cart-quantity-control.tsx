import type { GarmentSize } from "@/features/catalog/types";

export function CartQuantityControl({
  name,
  size,
  quantity,
  max,
  onChange,
}: {
  name: string;
  size: GarmentSize;
  quantity: number;
  max: number;
  onChange: (quantity: number) => void;
}) {
  const label = `quantity of ${name}, size ${size}`;

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs">Qty</span>
      <div
        role="group"
        aria-label={label}
        className="inline-flex items-center border border-ink/25"
      >
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={quantity <= 1}
          onClick={() => onChange(Math.max(1, quantity - 1))}
          className="grid size-10 place-items-center text-lg leading-none text-ink transition-colors hover:bg-ink/10 disabled:cursor-not-allowed disabled:text-ink/35"
        >
          -
        </button>
        <output
          aria-live="polite"
          aria-atomic="true"
          className="min-w-10 text-center font-mono text-sm"
        >
          {quantity}
        </output>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={quantity >= max}
          onClick={() => onChange(Math.min(max, quantity + 1))}
          className="grid size-10 place-items-center text-lg leading-none text-ink transition-colors hover:bg-ink/10 disabled:cursor-not-allowed disabled:text-ink/35"
        >
          +
        </button>
      </div>
    </div>
  );
}
