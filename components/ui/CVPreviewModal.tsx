"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, FileText } from "lucide-react";
import { cn } from "@/app/lib/utils";

function humanise(key: string) {
    return key
        .replace(/_/g, " ")
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/^./, (c) => c.toUpperCase());
}

// Recursively renders the structured `parsed_data` of a CV.
// Shared so profile, cover letter, proposals, practice and the optimizer can preview
// the resume the user is about to use, to confirm they picked the right one.
export const DynamicCVRenderer = ({ data, depth = 0 }: { data: any; depth?: number }) => {
    if (data === null || data === undefined) return null;

    if (typeof data === "string" || typeof data === "number" || typeof data === "boolean") {
        const strVal = data.toString();
        if (strVal.length > 80) {
            return <p className="mt-1 whitespace-pre-line rounded-xl bg-soft p-4 text-sm leading-[22px] text-ink-2">{strVal}</p>;
        }
        return <span className="text-sm font-medium text-ink">{strVal}</span>;
    }

    if (Array.isArray(data)) {
        if (data.length === 0) return null;
        if (typeof data[0] === "string" || typeof data[0] === "number") {
            return (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {data.map((item, idx) => (
                        <span key={idx} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-deep">
                            {item}
                        </span>
                    ))}
                </div>
            );
        }
        return (
            <div className="mt-2 space-y-3">
                {data.map((item, idx) => (
                    <div key={idx} className="rounded-xl border border-line bg-white p-4">
                        <DynamicCVRenderer data={item} depth={depth + 1} />
                    </div>
                ))}
            </div>
        );
    }

    if (typeof data === "object") {
        return (
            <div className={cn("mt-1 grid grid-cols-1 gap-x-8 gap-y-5", depth === 0 ? "md:grid-cols-2" : "md:grid-cols-1")}>
                {Object.entries(data).map(([key, value]) => {
                    if (value === null || value === undefined || value === "") return null;
                    const isFullWidthText = typeof value === "string" && value.length > 150;
                    const isComplex = typeof value === "object";
                    const colSpan = (isFullWidthText || isComplex) && depth === 0 ? "md:col-span-2" : "";
                    return (
                        <div key={key} className={cn("space-y-1", colSpan)}>
                            <div className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-4">{humanise(key)}</div>
                            <DynamicCVRenderer data={value} depth={depth + 1} />
                        </div>
                    );
                })}
            </div>
        );
    }
    return null;
};

interface CVPreviewModalProps {
    cv: { filename?: string; profile_name?: string; parsed_data?: any } | null;
    onClose: () => void;
}

export default function CVPreviewModal({ cv, onClose }: CVPreviewModalProps) {
    useEffect(() => {
        if (!cv) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [cv, onClose]);

    return (
        <AnimatePresence>
            {cv && (
                <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 sm:p-8">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
                    />
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Resume preview"
                        initial={{ opacity: 0, scale: 0.97, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97, y: 12 }}
                        transition={{ duration: 0.16 }}
                        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-20px_rgba(29,29,39,0.35)]"
                    >
                        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-50 text-brand">
                                    <FileText className="h-5 w-5" />
                                </span>
                                <div className="min-w-0">
                                    <h2 className="truncate text-base font-semibold leading-[22px] text-ink">
                                        {cv.profile_name || cv.filename || "Resume preview"}
                                    </h2>
                                    <p className="truncate text-[13px] leading-[18px] text-ink-3">
                                        {cv.profile_name && cv.filename ? cv.filename : "What AI reads from this resume"}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                aria-label="Close"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-line text-ink-3 transition-colors hover:bg-soft hover:text-ink"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="overflow-y-auto bg-canvas p-5 sm:p-6">
                            {cv.parsed_data ? (
                                <div className="rounded-2xl border border-line bg-white p-5 sm:p-7">
                                    <DynamicCVRenderer data={cv.parsed_data} />
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-16 text-center">
                                    <FileText className="mb-3 h-7 w-7 text-ink-4" />
                                    <p className="text-sm font-medium text-ink-3">No preview available for this resume yet.</p>
                                </div>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
