import type { ReactNode } from "react";

export function GlitchText({
  children,
  className,
  text,
}: {
  children: ReactNode;
  className?: string;
  text: string;
}) {
  return (
    <span className={`glitch-text ${className ?? ""}`}>
      <span
        aria-hidden="true"
        className="glitch-text__layer glitch-text__layer--accent"
      >
        {text}
      </span>
      <span
        aria-hidden="true"
        className="glitch-text__layer glitch-text__layer--secondary"
      >
        {text}
      </span>
      {children}
    </span>
  );
}
