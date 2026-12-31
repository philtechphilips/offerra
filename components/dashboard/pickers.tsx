"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { cvName, type CvRecord } from "@/app/lib/cv";
import { isLikelyHtml } from "@/app/lib/richText";
import type { JobApplication } from "@/app/store/jobStore";
import { CompanyMark, StageChip, inputClass } from "@/components/dashboard/ui";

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

export function JobPicker({ jobs, loading, value, onChange }: { jobs: JobApplication[]; loading?: boolean; value: string | null; onChange: (job: JobApplication) => void }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const close = useCallback(() => setOpen(false), []);
    const ref = useDismiss(open, close);
    const selected = jobs.find((j) => j.id === value);
    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        return q ? jobs.filter((j) => `${j.title} ${j.company}`.toLowerCase().includes(q)) : jobs;
    }, [jobs, query]);

    return (
        <div ref={ref} className="relative">
            <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={triggerClass}>
                {selected ? (
                    <>
                        <CompanyMark name={selected.company} size={38} />
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-base font-medium leading-6 text-ink">{selected.title}</span>
                            <span className="block truncate text-sm text-ink-3">{selected.company}</span>
                        </span>
                    </>
                ) : (
                    <span className="flex-1 text-base text-ink-3">{loading ? "Loading your jobs…" : "Choose a job"}</span>
                )}
                <ChevronDown className={cn("h-5 w-5 shrink-0 text-ink-4 transition-transform", open && "rotate-180")} />
            </button>
            {open && (
                <div className={menuClass}>
                    {jobs.length > 6 && (
                        <div className="relative border-b border-line p-2.5">
                            <Search className="pointer-events-none absolute left-6 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
                            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your jobs" aria-label="Search your jobs" className={cn(inputClass, "h-11 border-transparent bg-soft pl-10")} />
                        </div>
                    )}
                    <div role="listbox" className="max-h-[320px] overflow-y-auto p-2">
                        {shown.length === 0 && <p className="px-3 py-6 text-center text-[15px] text-ink-3">{jobs.length ? "No job matches that." : "You haven’t saved a job yet."}</p>}
                        {shown.map((job) => (
                            <button
                                key={job.id}
                                type="button"
                                role="option"
                                aria-selected={job.id === value}
                                onClick={() => {
                                    onChange(job);
                                    setOpen(false);
                                    setQuery("");
                                }}
                                className={cn("flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left hover:bg-soft", job.id === value && "bg-brand-50 hover:bg-brand-50")}
                            >
                                <CompanyMark name={job.company} size={34} />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[15px] font-medium leading-5 text-ink">{job.title}</span>
                                    <span className="block truncate text-sm leading-5 text-ink-3">{job.company}</span>
                                </span>
                                <StageChip status={job.status} />
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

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
export function DescriptionBox({ value, onChange, autoFocus, rows = 10, placeholder = "Paste the whole job post: the role, what they want, what you’d do." }: { value: string; onChange: (v: string) => void; autoFocus?: boolean; rows?: number; placeholder?: string }) {
    const short = value.trim().length > 0 && value.trim().length < MIN_DESCRIPTION;
    return (
        <div>
            <textarea
                value={value}
                autoFocus={autoFocus}
                rows={rows}
                onChange={(e) => onChange(e.target.value.slice(0, MAX_DESCRIPTION))}
                placeholder={placeholder}
                aria-label="Job description"
                className="block w-full resize-y rounded-2xl border border-line-strong bg-white px-4 py-3.5 text-[15px] leading-6 text-ink outline-none transition-colors placeholder:text-ink-4 hover:border-brand-300 focus:border-brand focus:ring-4 focus:ring-brand/10"
            />
            <p className={cn("mt-2 text-sm", short ? "text-warn" : "text-ink-4")}>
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
        <div role="status" className="rounded-[26px] bg-brand-50 px-6 py-9 sm:px-10 sm:py-12">
            <h2 className="font-display text-[26px] font-medium leading-8 tracking-[-0.025em] text-ink">{title}</h2>
            <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full bg-brand transition-[width] duration-300 ease-linear" style={{ width: `${Math.max(4, progress * 100)}%` }} />
            </div>
            <ol className="mt-7 space-y-3.5">
                {steps.map((step, i) => (
                    <li key={step} className={cn("flex items-center gap-3 text-base transition-colors", i < current ? "text-ink-3" : i === current ? "font-medium text-ink" : "text-ink-4")}>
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
            <p className="mt-7 text-sm text-ink-3">{elapsed > seconds * 1.3 ? "Nearly there. Long posts take a little longer." : `Usually about ${seconds} seconds.`}</p>
        </div>
    );
}
