import { Fragment, type ReactNode } from "react";

function renderInline(text: string, keyPrefix: string) {
  const parts: ReactNode[] = [];
  const expression = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;
  let lastIndex = 0;
  let partIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = expression.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    if (match[1]) {
      parts.push(
        <strong key={`${keyPrefix}-strong-${partIndex}`} className="font-semibold text-ink">
          {match[1]}
        </strong>,
      );
    } else {
      const label = match[2];
      const href = match[3];
      const safeHref =
        href.startsWith("/") && !href.startsWith("//")
          ? href
          : /^https:\/\//i.test(href)
            ? href
            : null;

      parts.push(
        safeHref ? (
          <a
            key={`${keyPrefix}-link-${partIndex}`}
            href={safeHref}
            target={safeHref.startsWith("http") ? "_blank" : undefined}
            rel={safeHref.startsWith("http") ? "noreferrer" : undefined}
            className="underline underline-offset-4"
          >
            {label}
          </a>
        ) : (
          label
        ),
      );
    }

    lastIndex = expression.lastIndex;
    partIndex += 1;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.map((part, index) =>
    typeof part === "string" ? (
      <Fragment key={`${keyPrefix}-text-${index}`}>{part}</Fragment>
    ) : (
      part
    ),
  );
}

export function PolicyDocument({ content }: { content: string }) {
  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let lineIndex = 0;

  while (lineIndex < lines.length) {
    const line = lines[lineIndex].trim();
    if (!line) {
      lineIndex += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      const className =
        heading[1].length <= 2
          ? "mb-5 mt-10 border-b border-ink/20 pb-3 font-display text-2xl font-bold uppercase"
          : "mb-3 mt-8 text-base font-semibold";
      const key = `heading-${lineIndex}`;

      blocks.push(
        heading[1].length <= 2 ? (
          <h2 key={key} className={className}>
            {renderInline(heading[2], key)}
          </h2>
        ) : (
          <h3 key={key} className={className}>
            {renderInline(heading[2], key)}
          </h3>
        ),
      );
      lineIndex += 1;
      continue;
    }

    if (line.startsWith("- ")) {
      const items: string[] = [];
      const startIndex = lineIndex;

      while (lineIndex < lines.length && lines[lineIndex].trim().startsWith("- ")) {
        items.push(lines[lineIndex].trim().slice(2));
        lineIndex += 1;
      }

      blocks.push(
        <ul
          key={`list-${startIndex}`}
          className="mb-5 ml-5 list-disc space-y-2 text-sm leading-7 text-ink/80"
        >
          {items.map((item, index) => (
            <li key={`${startIndex}-${index}`}>
              {renderInline(item, `list-${startIndex}-${index}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    const paragraphLines = [line];
    const startIndex = lineIndex;
    lineIndex += 1;

    while (
      lineIndex < lines.length &&
      lines[lineIndex].trim() &&
      !/^(#{1,6})\s+/.test(lines[lineIndex].trim()) &&
      !lines[lineIndex].trim().startsWith("- ")
    ) {
      paragraphLines.push(lines[lineIndex].trim());
      lineIndex += 1;
    }

    blocks.push(
      <p
        key={`paragraph-${startIndex}`}
        className="mb-4 text-sm leading-7 text-ink/80"
      >
        {renderInline(paragraphLines.join(" "), `paragraph-${startIndex}`)}
      </p>,
    );
  }

  return <div>{blocks}</div>;
}

export function PolicyReviewNotice({
  content,
  approved,
}: {
  content: string;
  approved: boolean;
}) {
  const hasUnfilledDetails = /\[[^\]]+\]/.test(content);

  if (!hasUnfilledDetails && approved) {
    return null;
  }

  return (
    <p
      role="note"
      className="mb-8 border-l-2 border-accent pl-3 text-xs leading-5 text-ink/70"
    >
      {hasUnfilledDetails &&
        "Details in square brackets still need to be completed. "}
      {!approved &&
        "This document has not been approved for publication in the admin settings."}
    </p>
  );
}
