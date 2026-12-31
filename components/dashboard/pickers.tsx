"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { cvName, type CvRecord } from "@/app/lib/cv";
import { isLikelyHtml } from "@/app/lib/richText";
import type { JobApplication } from "@/app/store/jobStore";

/** Shortest job description worth sending to the AI; the backend uses the same figure. */
export const MIN_DESCRIPTION = 60;
export const MAX_DESCRIPTION = 20000;

export function hasDescription(job?: Pick<JobApplication, "description"> | null) {
    return plainDescription(job?.description).length >= MIN_DESCRIPTION;
}

/** A saved description as plain text; some job boards hand over HTML. */
export function plainDescription(value?: string | null) {
    if (!value) return "";
    if (!isLikelyHtml(value) || typeof document === "undefined") return value.trim();
    const el = new DOMParser().parseFromString(value.replace(/<(br|\/p|\/li|\/h\d|\/div)[^>]*>/gi, "$&\n"), "text/html");
    return (el.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
}

/** Saved jobs, newest first, for choosing one. */
export function useJobChoices() {
    const [jobs, setJobs] = useState<JobApplication[]>([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        let alive = true;
        api.get("/jobs", { params: { per_page: 200 } })
            .then((res) => alive && setJobs(Array.isArray(res.data?.data) ? res.data.data : []))
            .catch(() => {})
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
    }, []);
    return { jobs, loading, setJobs };
}

function useDismiss(open: boolean, close: () => void) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;
        const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
        const key = (e: KeyboardEvent) => e.key === "Escape" && close();
        document.addEventListener("mousedown", down);
        document.addEventListener("keydown", key);
        return () => {
            document.removeEventListener("mousedown", down);
            document.removeEventListener("keydown", key);
        };
    }, [open, close]);
    return ref;
}

const triggerClass =
    "flex min-h-[64px] w-full items-center gap-3.5 rounded-2xl border border-line-strong bg-white px-4 py-3 text-left outline-none transition-colors hover:border-brand-300 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/10";
const menuClass = "absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line-strong bg-white";

export function CvPicker({ cvs, value, onChange }: { cvs: CvRecord[]; value: string | null; onChange: (id: string) => void }) {
    const [open, setOpen] = useState(false);
    const close = useCallback(() => setOpen(false), []);
    const ref = useDismiss(open, close);
    const selected = cvs.find((c) => c.id === value) ?? cvs[0];
    const note = (cv: CvRecord) => (cv.is_tailored ? "Tailored copy" : cv.is_active ? "Your main CV" : cv.document.current_title || "Uploaded CV");
    const inner = (cv: CvRecord) => (
        <>
            <span aria-hidden className="flex h-[42px] w-[33px] shrink-0 flex-col gap-[4px] rounded-[5px] border border-line-strong bg-white px-[5px] pt-[7px]">
                <span className="h-[3px] w-3/5 rounded-full bg-brand" />
                <span className="h-[2px] rounded-full bg-line-strong" />
                <span className="h-[2px] rounded-full bg-line-strong" />
                <span className="h-[2px] w-4/5 rounded-full bg-line-strong" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-medium leading-6 text-ink">{cvName(cv)}</span>
                <span className="block truncate text-sm text-ink-3">{note(cv)}</span>
            </span>
        </>
    );
    if (!selected) return null;
    const single = cvs.length === 1;
    return (
        <div ref={ref} className="relative">
            <button type="button" disabled={single} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={cn(triggerClass, single && "hover:border-line-strong")}>
                {inner(selected)}
                {!single && <ChevronDown className={cn("h-5 w-5 shrink-0 text-ink-4 transition-transform", open && "rotate-180")} />}
            </button>
            {open && (
                <div role="listbox" className={cn(menuClass, "max-h-[320px] overflow-y-auto p-2")}>
                    {cvs.map((cv) => (
                        <button
                            key={cv.id}
                            type="button"
                            role="option"
                            aria-selected={cv.id === selected.id}
                            onClick={() => {
                                onChange(cv.id);
                                setOpen(false);
                            }}
                            className="flex w-full items-center gap-3.5 rounded-xl px-2.5 py-2 text-left hover:bg-soft"
                        >
                            {inner(cv)}
                            {cv.id === selected.id && <Check className="h-5 w-5 text-brand" />}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

/** The job post, pasted by hand, with a word on how much is needed. */
export function DescriptionBox({ value, onChange, autoFocus, fill, rows = 10, placeholder = "Paste the whole job post: the role, what they want, what you’d do." }: { value: string; onChange: (v: string) => void; autoFocus?: boolean; /** Take all the height there is. */ fill?: boolean; rows?: number; placeholder?: string }) {
    const short = value.trim().length > 0 && value.trim().length < MIN_DESCRIPTION;
    return (
        <div className={cn(fill && "flex min-h-0 flex-1 flex-col")}>
            <textarea
                value={value}
                autoFocus={autoFocus}
                rows={rows}
                onChange={(e) => onChange(e.target.value.slice(0, MAX_DESCRIPTION))}
                placeholder={placeholder}
                aria-label="Job description"
                className={cn(
                    "block w-full rounded-2xl border border-line-strong bg-white text-ink outline-none transition-colors placeholder:text-ink-4 hover:border-brand-300 focus:border-brand focus:ring-4 focus:ring-brand/10",
                    fill ? "min-h-[260px] flex-1 resize-none px-5 py-5 text-base leading-[27px] sm:px-7 sm:py-6" : "resize-y px-4 py-3.5 text-[15px] leading-6"
                )}
            />
            <p className={cn("mt-2.5 shrink-0 text-[15px] leading-[22px]", short ? "text-warn" : "text-ink-4")}>
                {short ? "A little more, please. The full post works best." : value.length > MAX_DESCRIPTION * 0.9 ? `${(MAX_DESCRIPTION - value.length).toLocaleString()} characters left` : "The full post works best, requirements included."}
            </p>
        </div>
    );
}

/**
 * What the AI is doing while it works. The real call is one request, so the steps move on a timer and
 * the last one simply stays until the answer arrives.
 */
export function Working({ title, steps, seconds }: { title: string; steps: string[]; seconds: number }) {
    const [elapsed, setElapsed] = useState(0);
    useEffect(() => {
        const started = Date.now();
        const t = setInterval(() => setElapsed((Date.now() - started) / 1000), 250);
        return () => clearInterval(t);
    }, []);
    const each = seconds / steps.length;
    const current = Math.min(steps.length - 1, Math.floor(elapsed / each));
    const progress = 1 - Math.exp((-2.2 * elapsed) / seconds);
    return (
        <div role="status" className="flex flex-col justify-center rounded-[26px] bg-brand-50 px-6 py-12 sm:px-12 lg:min-h-[calc(100dvh-172px)]">
            <div className="mx-auto w-full max-w-[820px]">
            <h2 className="text-balance font-display text-[32px] font-medium leading-[38px] tracking-[-0.035em] text-ink sm:text-[48px] sm:leading-[54px]">{title}</h2>
            <div className="mt-9 h-2 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full bg-brand transition-[width] duration-300 ease-linear" style={{ width: `${Math.max(4, progress * 100)}%` }} />
            </div>
            <ol className="mt-9 space-y-4">
                {steps.map((step, i) => (
                    <li key={step} className={cn("flex items-center gap-3.5 text-[18px] leading-7 transition-colors", i < current ? "text-ink-3" : i === current ? "font-medium text-ink" : "text-ink-4")}>
                        {i < current ? (
                            <Check className="h-5 w-5 text-brand" />
                        ) : (
                            <span className="flex h-5 w-5 items-center justify-center">
                                <span className={cn("h-2 w-2 rounded-full", i === current ? "animate-pulse bg-brand" : "bg-brand-300")} />
                            </span>
                        )}
                        {step}
                    </li>
                ))}
            </ol>
            <p className="mt-9 text-base text-ink-3">{elapsed > seconds * 1.3 ? "Nearly there. Long posts take a little longer." : `Usually about ${seconds} seconds.`}</p>
            </div>
        </div>
    );
}
