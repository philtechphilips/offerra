"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CornerDownLeft, Menu, Search, X } from "lucide-react";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import type { JobApplication } from "@/app/store/jobStore";
import { useAuthStore } from "@/app/store/authStore";
import { useBillingEnabled } from "@/app/lib/useBillingEnabled";
import { NotificationDropdown } from "@/components/dashboard/NotificationDropdown";
import { Chip, CompanyMark, StageChip } from "@/components/dashboard/ui";

const PAGES = [
    { name: "Home", href: "/dashboard", words: "dashboard overview" },
    { name: "Jobs", href: "/dashboard/applications", words: "applications board pipeline" },
    { name: "Add a job", href: "/dashboard/applications?new=true", words: "new save track" },
    { name: "Interviews", href: "/dashboard/interviews", words: "rounds schedule" },
    { name: "Tailor CV", href: "/dashboard/optimizer", words: "optimize optimise resume match" },
    { name: "Cover letters", href: "/dashboard/cover-letter", words: "write letter" },
    { name: "Proposals", href: "/dashboard/proposals", words: "upwork referral outreach" },
    { name: "Practice", href: "/dashboard/prep", words: "interview questions prep" },
    { name: "Documents", href: "/dashboard/docsign", words: "docsign sign pdf offer nda" },
    { name: "CVs and profile", href: "/dashboard/profile", words: "resume upload public page" },
    { name: "Billing", href: "/dashboard/billing", words: "plan usage" },
    { name: "Settings", href: "/dashboard/settings", words: "account tone name" },
];

type Result = { key: string; href: string; node: React.ReactNode };

export function Header({ onMenuClick }: { onMenuClick?: () => void }) {
    const credits = useAuthStore((s) => s.user?.credits ?? 0);
    const billingEnabled = useBillingEnabled();
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [jobs, setJobs] = useState<JobApplication[]>([]);
    const [cursor, setCursor] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const boxRef = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                inputRef.current?.focus();
                setOpen(true);
            }
        };
        const onDown = (e: MouseEvent) => {
            if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
        };
        window.addEventListener("keydown", onKey);
        document.addEventListener("mousedown", onDown);
        return () => {
            window.removeEventListener("keydown", onKey);
            document.removeEventListener("mousedown", onDown);
        };
    }, []);

    useEffect(() => {
        setOpen(false);
        setQuery("");
    }, [pathname]);

    const term = query.trim();
    useEffect(() => {
        setCursor(0);
        if (term.length < 2) {
            setJobs([]);
            return;
        }
        let stale = false;
        const timer = setTimeout(() => {
            api.get("/jobs", { params: { search: term, per_page: 6 } })
                .then((res) => !stale && setJobs(Array.isArray(res.data?.data) ? res.data.data : []))
                .catch(() => !stale && setJobs([]));
        }, 180);
        return () => {
            stale = true;
            clearTimeout(timer);
        };
    }, [term]);

    const { jobResults, pageResults, all } = useMemo(() => {
        const q = term.toLowerCase();
        const jobResults: Result[] = jobs.map((job) => ({
            key: job.id,
            href: `/dashboard/applications/${job.id}`,
            node: (
                <>
                    <CompanyMark name={job.company} size={34} />
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium leading-5 text-ink">{job.title}</span>
                        <span className="block truncate text-sm leading-5 text-ink-3">{job.company}</span>
                    </span>
                    <StageChip status={job.status} />
                </>
            ),
        }));
        const pageResults: Result[] = PAGES.filter((p) => !q || `${p.name} ${p.words}`.toLowerCase().includes(q))
            .slice(0, q ? 4 : 6)
            .map((p) => ({ key: p.href, href: p.href, node: <span className="text-[15px] font-medium text-ink">{p.name}</span> }));
        return { jobResults, pageResults, all: [...jobResults, ...pageResults] };
    }, [jobs, term]);

    const go = (href: string) => {
        setOpen(false);
        setQuery("");
        inputRef.current?.blur();
        router.push(href);
    };

    const onInputKey = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setCursor((c) => (all.length ? (c + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length : 0));
        } else if (e.key === "Enter" && all[cursor]) {
            e.preventDefault();
            go(all[cursor].href);
        } else if (e.key === "Escape") {
            setOpen(false);
            inputRef.current?.blur();
        }
    };

    const list = (title: string, results: Result[], offset: number) =>
        results.length > 0 && (
            <div className="p-2">
                <div className="px-3 pb-1 pt-1.5 text-sm text-ink-4">{title}</div>
                {results.map((r, i) => {
                    const active = cursor === offset + i;
                    return (
                        <button
                            key={r.key}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onMouseEnter={() => setCursor(offset + i)}
                            onClick={() => go(r.href)}
                            className={cn("flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left", active && "bg-brand-50")}
                        >
                            {r.node}
                            {active && !r.key.includes("-") && <CornerDownLeft className="ml-auto h-4 w-4 text-ink-4" />}
                        </button>
                    );
                })}
            </div>
        );

    return (
        <header className="relative z-30 flex h-[76px] shrink-0 items-center gap-3 border-b border-line bg-white px-4 sm:px-6 lg:px-10">
            <button
                onClick={onMenuClick}
                aria-label="Open menu"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line-strong text-ink-2 lg:hidden"
            >
                <Menu className="h-5 w-5" />
            </button>

            <div ref={boxRef} className="relative w-full max-w-[460px]">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-4" />
                <input
                    ref={inputRef}
                    type="text"
                    role="combobox"
                    aria-expanded={open}
                    aria-label="Search jobs and pages"
                    value={query}
                    onFocus={() => setOpen(true)}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setOpen(true);
                    }}
                    onKeyDown={onInputKey}
                    placeholder="Search jobs and pages"
                    className="h-11 w-full rounded-xl border border-transparent bg-soft pl-11 pr-14 text-[15px] text-ink outline-none transition-colors placeholder:text-ink-4 hover:border-line-strong focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
                />
                {query ? (
                    <button onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink-4 hover:text-ink">
                        <X className="h-4 w-4" />
                    </button>
                ) : (
                    <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 font-sans text-sm text-ink-4 sm:block">⌘K</kbd>
                )}

                {open && (
                    <div role="listbox" className="absolute left-0 right-0 top-full mt-2 overflow-hidden rounded-2xl border border-line-strong bg-white">
                        {all.length === 0 ? (
                            <p className="px-5 py-6 text-[15px] text-ink-3">Nothing matches “{term}”.</p>
                        ) : (
                            <div className="max-h-[440px] divide-y divide-line overflow-y-auto">
                                {list("Jobs", jobResults, 0)}
                                {list(term ? "Pages" : "Go to", pageResults, jobResults.length)}
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="ml-auto flex items-center gap-3">
                {billingEnabled && (
                    <Link href="/dashboard/billing" className="hidden md:inline-flex">
                        <Chip tone={credits > 0 ? "blue" : "amber"} dot size="md">
                            {credits.toLocaleString()} {credits === 1 ? "credit" : "credits"} left
                        </Chip>
                    </Link>
                )}
                <NotificationDropdown />
            </div>
        </header>
    );
}
