import type { Metadata } from "next";
import { PageHeading } from "@/components/ui/page-heading";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers to common SWAG store questions.",
};

const questions = [
  {
    question: "How do drops work?",
    answer:
      "Each drop is a numbered collection. Pieces are available while stock lasts, and the next release is announced on the mailing list.",
  },
  {
    question: "How do I choose a size?",
    answer:
      "Open the size guide on a product page and check the fit description. If you are between sizes, use the product-specific fit note.",
  },
  {
    question: "Can I change my order?",
    answer:
      "Contact support as soon as possible with your order number. Changes depend on whether the order has been prepared for dispatch.",
  },
  {
    question: "Where do you deliver?",
    answer:
      "The prototype includes delivery destinations across Nigeria. Final coverage, delivery fees and timelines must be confirmed before launch.",
  },
  {
    question: "How do returns work?",
    answer:
      "The return and exchange process is still awaiting the store's approved policy. Contact support before sending an item back.",
  },
];

export default function FaqPage() {
  return (
    <>
      <PageHeading
        title="Questions, answered"
        description="A quick guide to drops, sizing, delivery and orders."
      />
      <section className="mx-auto max-w-[1000px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <div className="divide-y divide-ink/20">
          {questions.map((item) => (
            <details key={item.question} className="py-5">
              <summary className="cursor-pointer font-display text-xl font-bold uppercase">
                {item.question}
              </summary>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-ink/75">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
