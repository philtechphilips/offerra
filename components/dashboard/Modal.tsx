"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { Button } from "@/components/dashboard/ui";

/** A dialog over the page: Escape or a click outside closes it, and the keyboard stays inside while it's open. */
export function Modal({ open, onClose, title, subtitle, children, footer, width = 560 }: { open: boolean; onClose: () => void; title: ReactNode; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode; width?: number }) {
    const panel = useRef<HTMLDivElement>(null);
    const close = useRef(onClose);
    useEffect(() => {
        close.current = onClose;
    });

    useEffect(() => {
        if (!open) return;
        const opener = document.activeElement as HTMLElement | null;
        const focusables = () => [...(panel.current?.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex='0']") ?? [])];
        requestAnimationFrame(() => {
            if (!panel.current?.contains(document.activeElement)) (panel.current?.querySelector<HTMLElement>("input,textarea,select") ?? focusables()[0])?.focus();
        });
        const key = (e: KeyboardEvent) => {
            if (e.key === "Escape") close.current();
            if (e.key !== "Tab") return;
            const items = focusables();
            if (!items.length) return;
            const edge = e.shiftKey ? items[0] : items[items.length - 1];
            if (document.activeElement === edge) {
                e.preventDefault();
                (e.shiftKey ? items[items.length - 1] : items[0]).focus();
            }
        };
        document.addEventListener("keydown", key);
        return () => {
            document.removeEventListener("keydown", key);
            opener?.focus?.();
        };
    }, [open]);

    return (
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="absolute inset-0 bg-night/45" onClick={onClose} />
                    <motion.div
                        ref={panel}
                        role="dialog"
                        aria-modal="true"
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 16 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        style={{ maxWidth: width }}
                        className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[26px] bg-white sm:rounded-[26px]"
                    >
                        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-6 sm:px-8 sm:pt-7">
                            <div className="min-w-0">
                                <h2 className="font-display text-[24px] font-medium leading-[30px] tracking-[-0.025em] text-ink">{title}</h2>
                                {subtitle && <p className="mt-1 text-base text-ink-3">{subtitle}</p>}
                            </div>
                            <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-3 outline-none hover:bg-soft hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/20">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className={cn("overflow-y-auto px-6 py-5 sm:px-8", !footer && "pb-7")}>{children}</div>
                        {footer && <div className="flex flex-col-reverse gap-3 border-t border-line px-6 py-5 sm:flex-row sm:justify-end sm:px-8">{footer}</div>}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirm = "Delete", busy }: { open: boolean; onClose: () => void; onConfirm: () => void; title: ReactNode; body: ReactNode; confirm?: string; busy?: boolean }) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            width={460}
            footer={
                <>
                    <Button onClick={onClose}>Keep it</Button>
                    <Button variant="danger" loading={busy} onClick={onConfirm}>
                        {confirm}
                    </Button>
                </>
            }
        >
            <p className="text-base leading-[25px] text-ink-2">{body}</p>
        </Modal>
    );
}
