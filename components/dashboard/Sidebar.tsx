"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { ComponentType } from "react";
import {
    LayoutGrid,
    Briefcase,
    CalendarDays,
    UserRound,
    Sparkles,
    FileText,
    MessageSquare,
    Mic,
    PenLine,
    CreditCard,
    Settings,
    LogOut,
    ShieldCheck,
    X,
    ArrowUpRight,
} from "lucide-react";
import api from "@/app/lib/api";
import { useAuthStore } from "@/app/store/authStore";
import { useJobStore } from "@/app/store/jobStore";
import { cn } from "@/app/lib/utils";
import { CHROME_STORE_URL } from "@/app/lib/constants";
import { initials } from "@/components/dashboard/ui";

type NavItem = { name: string; href: string; icon: ComponentType<{ className?: string }>; count?: "total" | "interview" };

const yourJobs: NavItem[] = [
    { name: "Home", href: "/dashboard", icon: LayoutGrid },
    { name: "Jobs", href: "/dashboard/applications", icon: Briefcase, count: "total" },
    { name: "Interviews", href: "/dashboard/interviews", icon: CalendarDays, count: "interview" },
];

const tools: NavItem[] = [
    { name: "Tailor CV", href: "/dashboard/optimizer", icon: Sparkles },
    { name: "Cover letters", href: "/dashboard/cover-letter", icon: FileText },
    { name: "Proposals", href: "/dashboard/proposals", icon: MessageSquare },
    { name: "Practice", href: "/dashboard/prep", icon: Mic },
    { name: "Documents", href: "/dashboard/docsign", icon: PenLine },
];

const account: NavItem[] = [
    { name: "CVs and profile", href: "/dashboard/profile", icon: UserRound },
    { name: "Billing", href: "/dashboard/billing", icon: CreditCard },
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
];

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
    return (
        <Link href={href} className={cn("flex items-center gap-[9px]", className)}>
            <span className="flex h-[31px] w-[31px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-brand-50">
                <img src="/logo.png" alt="" className="h-full w-full object-contain" />
            </span>
            <span className="wordmark text-xl leading-[25px]">
                Offerra<span className="text-brand">.</span>
            </span>
        </Link>
    );
}

interface SidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
    const pathname = usePathname();
    const { clearAuth, user } = useAuthStore();
    const { stats, fetchStats } = useJobStore();

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    // Close the mobile drawer on navigation.
    useEffect(() => {
        onClose?.();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    const logout = () => {
        // End the session on the server too, not just in this browser.
        api.post("/logout").catch(() => {});
        clearAuth();
        window.location.href = "/login";
    };

    const counts = { total: stats?.total ?? 0, interview: stats?.by_status?.interview ?? 0 };

    const isActive = (href: string) => {
        if (href === "/dashboard") return pathname === href;
        if (href === "/dashboard/profile" && pathname?.startsWith("/dashboard/cv/")) return true; // the CV editor lives under CVs
        return pathname?.startsWith(href);
    };

    const renderItem = (item: NavItem) => {
        const active = isActive(item.href);
        const count = item.count ? counts[item.count] : 0;
        return (
            <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                    "group flex h-11 items-center gap-3 rounded-xl px-3 font-display text-[15px] font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
                    active ? "bg-brand text-white" : "text-ink-2 hover:bg-soft hover:text-ink"
                )}
            >
                <item.icon className={cn("h-[19px] w-[19px] shrink-0", active ? "text-white" : "text-ink-4 group-hover:text-ink-2")} />
                <span className="flex-1 truncate">{item.name}</span>
                {count > 0 && <span className={cn("text-sm font-medium tabular-nums", active ? "text-white/80" : "text-ink-4")}>{count}</span>}
            </Link>
        );
    };

    const groupLabel = "px-3 pb-1.5 pt-6 text-sm text-ink-4";

    const sidebarContent = (
        <aside className="flex h-full w-[264px] flex-col overflow-y-auto border-r border-line bg-white px-4 pb-5">
            <div className="flex h-[76px] shrink-0 items-center justify-between pl-2">
                <Logo href="/dashboard" />
                {onClose && (
                    <button
                        onClick={onClose}
                        aria-label="Close menu"
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-3 hover:bg-soft lg:hidden"
                    >
                        <X className="h-5 w-5" />
                    </button>
                )}
            </div>

            <nav aria-label="Main" className="flex flex-col gap-0.5">
                {yourJobs.map(renderItem)}
                <div className={groupLabel}>Get ready</div>
                {tools.map(renderItem)}
                <div className={groupLabel}>You</div>
                {account.map(renderItem)}
                {user?.role === "admin" && renderItem({ name: "Admin", href: "/admin", icon: ShieldCheck })}
            </nav>

            <div className="min-h-8 flex-1" />

            <a
                href={CHROME_STORE_URL}
                target="_blank"
                rel="noreferrer"
                className="group block rounded-2xl bg-brand-50 p-4 outline-none transition-colors hover:bg-brand-100 focus-visible:ring-4 focus-visible:ring-brand/20"
            >
                <span className="flex items-center justify-between font-display text-[15px] font-medium text-ink">
                    Get the extension
                    <ArrowUpRight className="h-4 w-4 text-brand" />
                </span>
                <span className="mt-1 block text-sm leading-5 text-ink-3">Save a job without leaving the page it’s on.</span>
            </a>

            <div className="mt-4 flex items-center gap-3 border-t border-line pt-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-medium text-white">
                    {initials(user?.name)}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium leading-5 text-ink">{user?.name || "Your account"}</span>
                    <span className="block truncate text-sm leading-5 text-ink-3">{user?.plan?.name || "Free beta"}</span>
                </span>
                <button
                    onClick={logout}
                    aria-label="Sign out"
                    title="Sign out"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-4 outline-none transition-colors hover:bg-danger-bg hover:text-danger focus-visible:ring-4 focus-visible:ring-brand/20"
                >
                    <LogOut className="h-[18px] w-[18px]" />
                </button>
            </div>
        </aside>
    );

    return (
        <>
            {isOpen && <div className="fixed inset-0 z-40 bg-night/40 lg:hidden" onClick={onClose} />}
            <div
                className={cn(
                    "fixed inset-y-0 left-0 z-50 transition-transform duration-300 ease-out lg:hidden",
                    isOpen ? "translate-x-0" : "invisible -translate-x-full"
                )}
            >
                {sidebarContent}
            </div>
            <div className="hidden h-full shrink-0 lg:block">{sidebarContent}</div>
        </>
    );
}
