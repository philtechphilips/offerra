"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { PaginationMeta, getPaginationLabel } from "@/app/lib/pagination";

interface PaginationControlsProps {
    meta: PaginationMeta;
    onPageChange: (nextPage: number) => void;
    itemLabel?: string;
    className?: string;
}

export function PaginationControls({
    meta,
    onPageChange,
    itemLabel = "items",
    className = "",
}: PaginationControlsProps) {
    if (meta.last_page <= 1) return null;

    const canGoPrev = meta.current_page > 1;
    const canGoNext = meta.current_page < meta.last_page;

    const btn =
        "flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-2 transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 disabled:pointer-events-none disabled:opacity-40";

    return (
        <nav aria-label="Pagination" className={`flex items-center justify-between border-t border-line bg-white px-5 py-3.5 ${className}`}>
            <p className="text-[13px] leading-[18px] text-ink-3">{getPaginationLabel(meta, itemLabel)}</p>
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    aria-label="Previous page"
                    disabled={!canGoPrev}
                    onClick={() => onPageChange(meta.current_page - 1)}
                    className={btn}
                >
                    <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                    type="button"
                    aria-label="Next page"
                    disabled={!canGoNext}
                    onClick={() => onPageChange(meta.current_page + 1)}
                    className={btn}
                >
                    <ChevronRight className="h-4 w-4" />
                </button>
            </div>
        </nav>
    );
}
