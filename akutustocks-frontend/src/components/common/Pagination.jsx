import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function buildPageRange(currentPage, totalPages, siblingCount = 1) {
  if (totalPages <= 1) return totalPages === 1 ? [1] : [];

  const totalSlots = siblingCount * 2 + 5; // 1, ..., left, current, right, ..., last
  if (totalPages <= totalSlots) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const leftSibling = Math.max(currentPage - siblingCount, 2);
  const rightSibling = Math.min(currentPage + siblingCount, totalPages - 1);

  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < totalPages - 1;

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftCount = 3 + siblingCount * 2;
    const leftPages = Array.from({ length: leftCount }, (_, i) => i + 1);
    return [...leftPages, "ellipsis-right", totalPages];
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    const rightCount = 3 + siblingCount * 2;
    const rightPages = Array.from(
      { length: rightCount },
      (_, i) => totalPages - rightCount + 1 + i
    );
    return [1, "ellipsis-left", ...rightPages];
  }

  const middlePages = Array.from(
    { length: rightSibling - leftSibling + 1 },
    (_, i) => leftSibling + i
  );
  return [1, "ellipsis-left", ...middlePages, "ellipsis-right", totalPages];
}

export default function Pagination({ page, pageCount, onChange, summary }) {
  if (!pageCount || pageCount <= 0) return null;

  const items = buildPageRange(page, pageCount, 1);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-2 pt-4 pb-2 pr-16 text-[13px] text-ink-muted sm:pr-20">
      <p className="min-w-0">{summary}</p>
      <nav
        aria-label="Halaman"
        className="flex max-w-full flex-wrap items-center gap-1"
      >
        <button
          type="button"
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Halaman sebelumnya"
          className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="size-4" />
        </button>

        {items.map((item) => {
          if (typeof item === "string") {
            return (
              <span
                key={item}
                aria-hidden="true"
                className="grid size-9 shrink-0 select-none place-items-center text-sm text-ink-muted"
              >
                …
              </span>
            );
          }

          const isActive = item === page;
          return (
            <button
              key={item}
              type="button"
              onClick={() => onChange(item)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-lg text-sm font-semibold",
                isActive ? "bg-primary text-white" : "text-primary hover:bg-canvas"
              )}
            >
              {item}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onChange(Math.min(pageCount, page + 1))}
          disabled={page >= pageCount}
          aria-label="Halaman berikutnya"
          className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="size-4" />
        </button>
      </nav>
    </div>
  );
}