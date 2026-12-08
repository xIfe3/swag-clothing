"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

export interface AdminFieldTip {
  fieldId: string;
  label: string;
  description: string;
}

export function AdminFieldTips({
  title,
  description,
  entries,
  preview,
}: {
  title: string;
  description: string;
  entries: readonly AdminFieldTip[];
  preview: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const highlightTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    },
    [],
  );

  function highlightField(fieldId: string) {
    dialogRef.current?.close();
    window.requestAnimationFrame(() => {
      const field = document.querySelector<HTMLElement>(
        `[data-admin-field="${fieldId}"]`,
      );
      if (!field) return;
      field.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "center",
      });
      field.focus({ preventScroll: true });
      field.classList.add("admin-field-highlight");
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = window.setTimeout(() => {
        field.classList.remove("admin-field-highlight");
        highlightTimerRef.current = null;
      }, 1800);
    });
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-controls="admin-field-tips-dialog"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex min-h-10 items-center gap-2 border border-ink/30 px-3 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
      >
        <span className="admin-tip-bulb" aria-hidden="true" />
        Field tips
      </button>
      <dialog
        ref={dialogRef}
        id="admin-field-tips-dialog"
        aria-labelledby="admin-field-tips-title"
        className="admin-guide-dialog"
        onClose={() => triggerRef.current?.focus()}
      >
        <div className="p-5 sm:p-7">
          <header className="mb-6 flex items-start justify-between gap-5 border-b border-ink/20 pb-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent">
                Admin field guide
              </p>
              <h2
                id="admin-field-tips-title"
                className="mt-2 font-display text-3xl font-bold uppercase"
              >
                {title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/75">
                {description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-10 shrink-0 border border-ink/30 px-3 text-sm hover:border-accent"
            >
              Close
            </button>
          </header>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <section aria-label="Live storefront preview">
              <h3 className="mb-3 font-display text-lg font-bold uppercase">
                How it can look in the shop
              </h3>
              {preview}
            </section>
            <section aria-label="What the form fields control">
              <h3 className="mb-3 font-display text-lg font-bold uppercase">
                Select a field to highlight it
              </h3>
              <ol className="border-y border-ink/20">
                {entries.map((entry) => (
                  <li
                    key={entry.fieldId}
                    className="border-b border-ink/10 last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => highlightField(entry.fieldId)}
                      className="grid min-h-16 w-full gap-1 py-3 text-left hover:text-accent sm:grid-cols-[minmax(7rem,0.4fr)_1fr] sm:gap-4"
                    >
                      <span className="font-semibold">{entry.label}</span>
                      <span className="text-sm font-normal leading-5 text-ink/75">
                        {entry.description}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </dialog>
    </>
  );
}
