"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, Menu, XCircle } from "lucide-react";
import { useJobStore } from "@/app/store/jobStore";
import { NotificationDropdown } from "@/components/dashboard/NotificationDropdown";
import { Chip } from "@/components/dashboard/ui";
import { useAuthStore } from "@/app/store/authStore";
import { useBillingEnabled } from "@/app/lib/useBillingEnabled";

interface HeaderProps {
    onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
    const { search, setSearch, fetchJobs } = useJobStore();
    const credits = useAuthStore((s) => s.user?.credits ?? 0);
    const billingEnabled = useBillingEnabled();
    const [localSearch, setLocalSearch] = useState(search);
    const inputRef = useRef<HTMLInputElement>(null);
    const pathname = usePathname();
    const router = useRouter();

    // ⌘K / Ctrl+K focuses the search.
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "k") {
                e.preventDefault();
                inputRef.current?.focus();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    // Keep the input in sync when another component (e.g. the Applications
    // filter bar) changes the shared search term.
    useEffect(() => {
        setLocalSearch(search);
    }, [search]);

    // Debounced push to the shared store; only when the value really differs.
    useEffect(() => {
        if (localSearch === search) return;
        const timer = setTimeout(() => {
            setSearch(localSearch);
            fetchJobs(true);
            if (localSearch && !pathname?.startsWith("/dashboard/applications")) {
                router.push("/dashboard/applications");
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [localSearch, search, setSearch, fetchJobs, pathname, router]);

    return (
        <header className="flex items-center gap-3 pb-2 pt-5 lg:min-h-[100px] lg:pb-0">
            <button
                onClick={onMenuClick}
                aria-label="Open menu"
                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] border border-line bg-white text-ink-2 lg:hidden"
            >
                <Menu className="h-[18px] w-[18px]" />
            </button>

            <div className="relative w-full max-w-[380px]">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
                <input
                    ref={inputRef}
                    type="text"
                    value={localSearch}
                    onChange={(e) => setLocalSearch(e.target.value)}
                    placeholder="Search jobs, companies or pages…"
                    className="h-[42px] w-full rounded-[10px] border border-line bg-white pl-10 pr-12 text-sm text-ink outline-none transition-colors placeholder:text-ink-4 focus:border-brand focus:ring-4 focus:ring-brand/10"
                />
                {localSearch ? (
                    <button
                        onClick={() => {
                            setLocalSearch("");
                            setSearch("");
                            fetchJobs(true);
                        }}
                        aria-label="Clear search"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-4 hover:text-ink-2"
                    >
                        <XCircle className="h-4 w-4" />
                    </button>
                ) : (
                    <kbd className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-md bg-soft px-[7px] py-[3px] font-sans text-[11px] font-medium text-ink-3 sm:block">
                        ⌘K
                    </kbd>
                )}
            </div>

            <div className="ml-auto flex items-center gap-3">
                {billingEnabled === false && (
                    <Chip tone="green" dot size="md" className="hidden md:inline-flex">
                        Free beta · all AI features on
                    </Chip>
                )}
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
