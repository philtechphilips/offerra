"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { Clock, Eye, FileText, Trash2 } from "lucide-react";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { Button, EmptyState, FileOption, StepCard } from "@/components/dashboard/ui";

/* Shared parts of the AI writing tools (cover letter, proposals). */

export const JD_MAX = 20000;

export function cvTitle(cv: any) {
    return cv?.filename || cv?.profile_name || "Untitled resume";
}

/** The user's resumes, with the active one picked to start. */
export function useResumes() {
    const [cvs, setCvs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        api.get("/cv")
            .then((res) => {
                if (cancelled) return;
                const list = res.data?.cvs || [];
                setCvs(list);
                const active = list.find((c: any) => c.is_active) ?? list[0];
                if (active) setSelectedId((current) => current ?? active.id);
            })
            .catch(() => console.error("Failed to load CVs"))
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, []);

    return { cvs, loading, selectedId, setSelectedId };
}

/** Reads ?job=<id> and fills in that saved job's description. Returns "Title · Company". */
export function useJobFromQuery(onDescription: (text: string) => void) {
    const [label, setLabel] = useState<string | null>(null);
    const cb = useRef(onDescription);
    useEffect(() => {
        cb.current = onDescription;
    });

    useEffect(() => {
        const jobId = new URLSearchParams(window.location.search).get("job");
        if (!jobId) return;
        api.get(`/jobs/${jobId}`)
            .then((res) => {
                const job = res.data;
                if (!job) return;
                setLabel([job.title, job.company].filter(Boolean).join(" · ") || null);
                if (job.description?.trim()) cb.current(String(job.description).slice(0, JD_MAX));
            })
            .catch(() => {
                /* the global handler reports errors */
            });
    }, []);

    return label;
}

/** A short list kept in this browser's storage, newest first. */
export function useLocalHistory<T extends { id: string }>(key: string, max = 12) {
    const [items, setItems] = useState<T[]>([]);

    useEffect(() => {
        try {
            const list = JSON.parse(localStorage.getItem(key) || "[]");
            setItems(Array.isArray(list) ? list : []);
        } catch {
            setItems([]);
        }
    }, [key]);

    const save = useCallback(
        (next: T[]) => {
            const trimmed = next.slice(0, max);
            setItems(trimmed);
            try {
                localStorage.setItem(key, JSON.stringify(trimmed));
            } catch {
                /* storage full or blocked */
            }
        },
        [key, max]
    );

    const add = useCallback((item: T) => {
        let current: T[] = [];
        try {
            current = JSON.parse(localStorage.getItem(key) || "[]");
        } catch {
            current = [];
        }
        save([item, ...(Array.isArray(current) ? current : [])]);
    }, [key, save]);

    const remove = useCallback((id: string) => save(items.filter((i) => i.id !== id)), [items, save]);

    return { items, add, remove };
}

/** A label for a saved item: the linked job, or the first line of the description. */
export function labelFor(jobLabel: string | null, jd: string, fallback: string) {
    if (jobLabel) return jobLabel;
    const first = jd.trim().split("\n")[0] ?? "";
    return first.length > 60 ? `${first.slice(0, 57)}…` : first || fallback;
}

/** Step 1 of the writing tools: shows the chosen resume, with Preview and Change. */
export function ResumeStep({
    n = 1,
    cvs,
    loading,
    selectedId,
    onSelect,
    onPreview,
}: {
    n?: number;
    cvs: any[];
    loading: boolean;
    selectedId: string | null;
    onSelect: (id: string) => void;
    onPreview: (cv: any) => void;
}) {
    const [choosing, setChoosing] = useState(false);
    const selected = cvs.find((c) => c.id === selectedId);

    return (
        <StepCard n={n} title="Resume" subtitle={loading ? "Loading…" : selected ? cvTitle(selected) : "No resume yet"}>
            {!loading && cvs.length === 0 ? (
                <EmptyState
                    icon={FileText}
                    title="No resumes yet"
                    body="Upload your CV in Profile first, then come back."
                    action={<Button variant="primary" href="/dashboard/profile">Go to Profile</Button>}
                    className="py-5"
                />
            ) : choosing ? (
                <div role="radiogroup" aria-label="Resume" className="max-h-[300px] space-y-2.5 overflow-y-auto">
                    {cvs.map((cv) => (
                        <FileOption
                            key={cv.id}
                            icon={FileText}
                            selected={selectedId === cv.id}
                            onClick={() => {
                                onSelect(cv.id);
                                setChoosing(false);
                            }}
                            title={cvTitle(cv)}
                            meta={[cv.filename && cv.profile_name ? cv.profile_name : null, cv.is_active ? "Active" : null].filter(Boolean).join(" · ") || undefined}
                            action={
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onPreview(cv);
                                    }}
                                    aria-label="Preview resume"
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-4 transition-colors hover:bg-white hover:text-brand"
                                >
                                    <Eye className="h-4 w-4" />
                                </button>
                            }
                        />
                    ))}
                </div>
            ) : (
                selected && (
                    <div className="-mt-1 flex gap-1 pl-[26px]">
                        <Button size="sm" variant="ghost" icon={Eye} onClick={() => onPreview(selected)}>
                            Preview
                        </Button>
                        {cvs.length > 1 && (
                            <Button size="sm" variant="ghost" onClick={() => setChoosing(true)}>
                                Change
                            </Button>
                        )}
                    </div>
                )
            )}
        </StepCard>
    );
}

export type HistoryEntry = { id: string; title: string; meta?: string };

/** The "History" button and its menu of recent items. */
export function HistoryMenu({
    title,
    note,
    empty,
    items,
    onOpen,
    onRemove,
    icon: Icon = FileText,
}: {
    title: string;
    note?: string;
    empty: string;
    items: HistoryEntry[];
    onOpen: (id: string) => void;
    onRemove?: (id: string) => void;
    icon?: ComponentType<{ className?: string }>;
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", close);
        document.addEventListener("keydown", esc);
        return () => {
            document.removeEventListener("mousedown", close);
            document.removeEventListener("keydown", esc);
        };
    }, [open]);

    return (
        <div ref={ref} className="relative">
            <Button icon={Clock} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
                History
            </Button>
            {open && (
                <div className="absolute right-0 top-full z-30 mt-2 w-80 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_16px_40px_-12px_rgba(29,29,39,0.18)]">
                    <div className="border-b border-line px-4 py-3">
                        <div className="text-sm font-semibold text-ink">{title}</div>
                        {note && <div className="text-xs text-ink-3">{note}</div>}
                    </div>
                    <div className="max-h-80 overflow-y-auto p-1.5">
                        {items.length === 0 ? (
                            <p className="px-3 py-6 text-center text-[13px] text-ink-3">{empty}</p>
                        ) : (
                            items.map((item) => (
                                <div key={item.id} className="group flex items-center gap-1 rounded-[10px] transition-colors hover:bg-soft">
                                    <button
                                        onClick={() => {
                                            setOpen(false);
                                            onOpen(item.id);
                                        }}
                                        className="flex min-w-0 flex-1 items-center gap-3 px-2.5 py-2 text-left"
                                    >
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-soft text-ink-3 group-hover:bg-white">
                                            <Icon className="h-4 w-4" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-[13px] font-medium text-ink">{item.title}</span>
                                            {item.meta && <span className="block truncate text-xs text-ink-3">{item.meta}</span>}
                                        </span>
                                    </button>
                                    {onRemove && (
                                        <button
                                            onClick={() => onRemove(item.id)}
                                            aria-label="Remove from history"
                                            className="mr-1.5 rounded-lg p-1.5 text-ink-4 opacity-0 transition-all hover:bg-danger-bg hover:text-danger focus:opacity-100 group-hover:opacity-100"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/** The job description box with a character count. */
export function JobDescriptionBox({
    value,
    onChange,
    placeholder,
    height = 150,
}: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    height?: number;
}) {
    return (
        <div className="rounded-xl border border-line bg-soft transition-colors focus-within:border-brand focus-within:bg-white focus-within:ring-4 focus-within:ring-brand/10">
            <textarea
                value={value}
                onChange={(e) => onChange(e.target.value.slice(0, JD_MAX))}
                placeholder={placeholder}
                style={{ height }}
                className="block w-full resize-none bg-transparent px-4 pt-4 text-sm leading-[22px] text-ink-2 outline-none placeholder:text-ink-4"
            />
            <div className="px-4 pb-3 pt-2 text-right font-mono text-xs text-ink-4">
                {value.length.toLocaleString()} / {JD_MAX.toLocaleString()}
            </div>
        </div>
    );
}

/** An editable text that grows with its content, set like a page. */
export function PaperText({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
    const ref = useRef<HTMLTextAreaElement>(null);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight}px`;
    }, [value]);
    return (
        <textarea
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            spellCheck
            aria-label={label}
            className="block min-h-[360px] w-full resize-none overflow-hidden bg-transparent text-[15px] leading-[25px] text-ink-2 outline-none"
        />
    );
}

/** The empty or loading state of a writer's output card. */
export function OutputPlaceholder({
    icon: Icon,
    busy,
    title,
    busyTitle,
    body,
    busyBody,
}: {
    icon: ComponentType<{ className?: string }>;
    busy: boolean;
    title: ReactNode;
    busyTitle: ReactNode;
    body: ReactNode;
    busyBody: ReactNode;
}) {
    return (
        <div className="flex min-h-[460px] flex-col items-center justify-center px-8 py-12 text-center">
            <span className={cn("flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand", busy && "animate-pulse")}>
                <Icon className="h-5 w-5" />
            </span>
            <div className="mt-3.5 text-[15px] font-semibold text-ink">{busy ? busyTitle : title}</div>
            <p className="mt-1.5 max-w-sm text-[13px] leading-5 text-ink-3">{busy ? busyBody : body}</p>
        </div>
    );
}

/** Prints plain text as a simple A4 page, so the browser can save it as PDF. */
export function printText(title: string, text: string) {
    const win = window.open("", "_blank");
    if (!win) return;
    const safe = (text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const safeTitle = title.replace(/</g, "&lt;");
    win.document.write(`
        <html>
            <head>
                <title>${safeTitle}</title>
                <style>
                    body { font-family: 'Georgia', serif; line-height: 1.6; padding: 40mm 25mm; max-width: 210mm; margin: 0 auto; color: #1a1a1a; font-size: 11pt; }
                    .content { white-space: pre-wrap; }
                    @page { size: A4; margin: 0; }
                </style>
            </head>
            <body>
                <div class="content">${safe}</div>
                <script>window.onload = function() { window.print(); window.close(); }</script>
            </body>
        </html>
    `);
    win.document.close();
}
