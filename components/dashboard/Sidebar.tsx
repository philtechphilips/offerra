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
    ChevronsUpDown,
    ShieldCheck,
    X,
    ArrowUpRight,
} from "lucide-react";
import { useAuthStore } from "@/app/store/authStore";
import { useJobStore } from "@/app/store/jobStore";
import { cn } from "@/app/lib/utils";
import { CHROME_STORE_URL } from "@/app/lib/constants";
import { initials } from "@/components/dashboard/ui";

type NavItem = { name: string; href: string; icon: ComponentType<{ className?: string }>; count?: "total" | "interview" };

const yourJobs: NavItem[] = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutGrid },
    { name: "Applications", href: "/dashboard/applications", icon: Briefcase, count: "total" },
    { name: "Interviews", href: "/dashboard/interviews", icon: CalendarDays, count: "interview" },
];

const tools: NavItem[] = [
    { name: "Profile", href: "/dashboard/profile", icon: UserRound },
    { name: "Optimize CV", href: "/dashboard/optimizer", icon: Sparkles },
    { name: "Cover letter", href: "/dashboard/cover-letter", icon: FileText },
    { name: "Proposals", href: "/dashboard/proposals", icon: MessageSquare },
    { name: "Practice", href: "/dashboard/prep", icon: Mic },
    { name: "DocSign", href: "/dashboard/docsign", icon: PenLine },
];

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
    return (
        <Link href={href} className={cn("flex items-center gap-[9px]", className)}>
            <span className="flex h-[31px] w-[31px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#F0F4FF]">
                <img src="/logo.png" alt="" className="h-full w-full object-contain" />
            </span>
            <span className="wordmark text-xl leading-[25px]">
                Offerra<span className="text-[#1C4ED8]">.</span>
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
        clearAuth();
        window.location.href = "/login";
    };

    const counts = { total: stats?.total ?? 0, interview: stats?.by_status?.interview ?? 0 };
    const subtitle = [user?.professional_headline, user?.plan?.name || "Free beta"].filter(Boolean).join(" · ");

    const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname?.startsWith(href));

    const renderItem = (item: NavItem) => {
        const active = isActive(item.href);
        const count = item.count ? counts[item.count] : 0;
        return (
            <Link
                key={item.href}
                href={item.href}
                className={cn(
                    "group flex h-[42px] items-center gap-3 rounded-[10px] py-[7px] pl-[7px] pr-2.5 text-sm font-medium leading-5 transition-colors",
                    active ? "bg-brand-50 text-ink" : "text-ink-2 hover:bg-soft hover:text-ink"
                )}
            >
                <span
                    className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                        active ? "bg-brand text-white" : "text-ink-3 group-hover:text-ink-2"
                    )}
                >
                    <item.icon className="h-[17px] w-[17px]" />
                </span>
                <span className="flex-1 truncate">{item.name}</span>
                {count > 0 && (
                    <span className={cn("font-mono text-xs font-medium", active ? "text-brand" : "text-ink-4")}>{count}</span>
                )}
            </Link>
        );
    };

    const sidebarContent = (
        <aside className="flex h-full w-[248px] flex-col overflow-y-auto border-r border-line bg-white px-4 pb-4 pt-6">
            <div className="flex items-center justify-between pb-5 pl-2">
                <Logo href="/dashboard" />
                {onClose && (
                    <button
                        onClick={onClose}
                        aria-label="Close menu"
                        className="flex h-9 w-9 items-center justify-center rounded-[10px] text-ink-3 hover:bg-soft lg:hidden"
                    >
                        <X className="h-[18px] w-[18px]" />
                    </button>
                )}
            </div>

            <Link
                href="/dashboard/profile"
                className="flex items-center gap-2.5 rounded-xl border border-line py-2.5 pl-2.5 pr-3 transition-colors hover:border-line-strong"
            >
                <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">
                    {initials(user?.name)}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold leading-5 text-ink">{user?.name || "Your account"}</span>
                    <span className="block truncate text-xs leading-4 text-ink-3">{subtitle}</span>
                </span>
                <ChevronsUpDown className="h-4 w-4 shrink-0 text-ink-4" />
            </Link>

            <nav className="mt-4 flex flex-col gap-0.5">
                <div className="px-2.5 pb-1.5 pt-3.5 text-xs font-medium leading-4 text-ink-4">Your jobs</div>
                {yourJobs.map(renderItem)}
                <div className="px-2.5 pb-1.5 pt-3.5 text-xs font-medium leading-4 text-ink-4">Tools</div>
                {tools.map(renderItem)}
                <div className="py-2">
                    <div className="h-px bg-line" />
                </div>
                {renderItem({ name: "Billing", href: "/dashboard/billing", icon: CreditCard })}
                {user?.role === "admin" && renderItem({ name: "Admin portal", href: "/admin", icon: ShieldCheck })}
            </nav>

            <div className="min-h-6 flex-1" />

            <a
                href={CHROME_STORE_URL}
                target="_blank"
                rel="noreferrer"
                className="group block space-y-2 rounded-xl bg-soft p-3.5 transition-colors hover:bg-brand-50"
            >
                <span className="flex items-center gap-2 text-[13px] font-medium leading-[18px] text-ink">
                    <span className="h-[7px] w-[7px] rounded-full bg-brand" />
                    Chrome extension
                    <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-ink-4 group-hover:text-brand" />
                </span>
                <span className="block text-xs leading-[17px] text-ink-3">
                    Saves jobs from LinkedIn, Indeed and 50+ boards as you browse.
                </span>
            </a>

            <div className="mt-1 flex flex-col">
                <Link
                    href="/dashboard/settings"
                    className={cn(
                        "flex items-center gap-3 rounded-[10px] py-1.5 pl-[7px] pr-2.5 text-sm font-medium leading-5 transition-colors",
                        isActive("/dashboard/settings") ? "text-ink" : "text-ink-2 hover:text-ink"
                    )}
                >
                    <span className="flex h-7 w-7 items-center justify-center text-ink-3">
                        <Settings className="h-[17px] w-[17px]" />
                    </span>
                    Settings
                </Link>
                <button
                    onClick={logout}
                    className="flex items-center gap-3 rounded-[10px] py-1 pl-[7px] pr-2.5 text-left text-sm font-medium leading-5 text-ink-2 transition-colors hover:text-danger"
                >
                    <span className="flex h-7 w-7 items-center justify-center text-ink-3">
                        <LogOut className="h-[17px] w-[17px]" />
                    </span>
                    Sign out
                </button>
            </div>
        </aside>
    );

    return (
        <>
            {isOpen && <div className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm lg:hidden" onClick={onClose} />}
            <div
                className={cn(
                    "fixed inset-y-0 left-0 z-50 transition-transform duration-300 ease-in-out lg:hidden",
                    isOpen ? "translate-x-0" : "-translate-x-full"
                )}
            >
                {sidebarContent}
            </div>
            <div className="hidden h-full shrink-0 lg:block">{sidebarContent}</div>
        </>
    );
}
