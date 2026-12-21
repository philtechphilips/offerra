"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, HelpCircle, Loader2, X } from "lucide-react";
import { cn } from "@/app/lib/utils";

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmLabel?: string;
    isLoading?: boolean;
    /** "danger" for deleting or clearing things; "primary" for anything else. */
    tone?: "danger" | "primary";
}

export function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    confirmLabel = "Delete",
    isLoading = false,
    tone = "danger",
}: ConfirmModalProps) {
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && !isLoading && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOpen, isLoading, onClose]);

    const Icon = tone === "danger" ? AlertTriangle : HelpCircle;

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => !isLoading && onClose()}
                        className="fixed inset-0 bg-ink/40 backdrop-blur-sm"
                    />

                    <motion.div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="confirm-title"
                        aria-describedby="confirm-description"
                        initial={{ opacity: 0, scale: 0.97, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97, y: 12 }}
                        transition={{ duration: 0.16 }}
                        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-20px_rgba(29,29,39,0.35)]"
                    >
                        <div className="flex items-start gap-3.5 p-6 pb-0">
                            <span
                                className={cn(
                                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                                    tone === "danger" ? "bg-danger-bg text-danger" : "bg-brand-50 text-brand"
                                )}
                            >
                                <Icon className="h-5 w-5" />
                            </span>
                            <div className="min-w-0 flex-1 pt-0.5">
                                <h2 id="confirm-title" className="text-base font-semibold leading-[22px] text-ink">
                                    {title}
                                </h2>
                                <p id="confirm-description" className="mt-1.5 text-sm leading-[21px] text-ink-3">
                                    {description}
                                </p>
                            </div>
                            <button
                                onClick={onClose}
                                disabled={isLoading}
                                aria-label="Close"
                                className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-4 transition-colors hover:bg-soft hover:text-ink disabled:opacity-40"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="flex gap-2.5 p-6">
                            <button
                                onClick={onClose}
                                disabled={isLoading}
                                className="h-[42px] flex-1 rounded-[10px] border border-line-strong bg-white text-sm font-medium text-ink transition-colors hover:bg-soft disabled:opacity-40"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={onConfirm}
                                disabled={isLoading}
                                className={cn(
                                    "flex h-[42px] flex-1 items-center justify-center gap-2 rounded-[10px] text-sm font-medium text-white transition-colors disabled:opacity-60",
                                    tone === "danger" ? "bg-danger hover:bg-[#A8380A]" : "bg-brand hover:bg-brand-deep"
                                )}
                            >
                                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                                {confirmLabel}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
