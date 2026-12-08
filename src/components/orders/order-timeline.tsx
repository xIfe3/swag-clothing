import type { OrderStatus } from "@/shared/types/commerce";

const timelineSteps: readonly {
  status: OrderStatus;
  title: string;
  description: string;
}[] = [
  {
    status: "confirmed",
    title: "Order confirmed",
    description: "We have received the order.",
  },
  {
    status: "processing",
    title: "Preparing order",
    description: "The pieces are being prepared for dispatch.",
  },
  {
    status: "shipped",
    title: "On the way",
    description: "The package has left for the delivery address.",
  },
  {
    status: "delivered",
    title: "Delivered",
    description: "The package has reached its destination.",
  },
];

export function OrderTimeline({ status }: { status: OrderStatus }) {
  const activeIndex = timelineSteps.findIndex((step) => step.status === status);

  return (
    <ol className="mt-6 border-l border-ink/25 pl-5">
      {timelineSteps.map((step, index) => (
        <li
          key={step.status}
          className={`relative pb-7 last:pb-0 ${
            index <= activeIndex ? "text-ink" : "text-ink/55"
          }`}
          aria-current={index === activeIndex ? "step" : undefined}
        >
          <span
            className={`absolute -left-[1.57rem] top-1 size-3 border border-ink ${
              index <= activeIndex ? "bg-ink" : "bg-paper"
            }`}
            aria-hidden="true"
          />
          <h3 className="text-sm font-semibold">{step.title}</h3>
          <p className="mt-1 text-xs leading-5">{step.description}</p>
        </li>
      ))}
    </ol>
  );
}
