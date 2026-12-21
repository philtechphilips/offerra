"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { ComponentType } from "react";
import {
    LayoutGrid,
    Users,
    BarChart3,
    Settings,
    LogOut,
    ShieldCheck,
    X,
    CreditCard,
    ArrowLeft,
} from "lucide-react";
import { cn } from "@/app/lib/utils";
import { useAuthStore } from "@/app/store/authStore";
import { Logo } from "@/components/dashboard/Sidebar";
import { initials } from "@/components/dashboard/ui";

type NavItem = { name: string; href: string; icon: ComponentType<{ className?: string }> };

const adminNavigation: NavItem[] = [
    { name: "Overview", href: "/admin", icon: LayoutGrid },
    { name: "Users", href: "/admin/users", icon: Users },
    { name: "Job analytics", href: "/admin/jobs", icon: BarChart3 },
    { name: "Plans", href: "/admin/billing", icon: CreditCard },
    { name: "Settings", href: "/admin/settings", icon: Settings },
];

interface AdminSidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
}

export function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
    const pathname = usePathname();
    const { clearAuth, user } = useAuthStore();

    // Close the mobile drawer on navigation.
    useEffect(() => {
        onClose?.();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    // Escape closes the mobile drawer.
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose?.();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOpen, onClose]);

    const logout = () => {
        clearAuth();
        window.location.href = "/login";
    };

    const isActive = (href: string) => (href === "/admin" ? pathname === href : pathname?.startsWith(href));

    const sidebarContent = (
        <aside className="flex h-full w-[248px] flex-col overflow-y-auto border-r border-line bg-white px-4 pb-4 pt-6">
            <div className="flex items-center justify-between pb-5 pl-2">
                <Logo href="/" />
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

            <div className="flex items-center gap-2.5 rounded-xl border border-line py-2.5 pl-2.5 pr-3">
                <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-night text-xs font-semibold text-white">
                    {user?.name ? initials(user.name) : "AD"}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold leading-5 text-ink">{user?.name || "Administrator"}</span>
                    <span className="flex items-center gap-1 text-xs leading-4 text-ink-3">
                        <ShieldCheck className="h-3 w-3 shrink-0 text-brand" />
                        Admin
                    </span>
                </span>
            </div>

            <nav aria-label="Admin" className="mt-4 flex flex-col gap-0.5">
                <div className="px-2.5 pb-1.5 pt-3.5 text-xs font-medium leading-4 text-ink-4">Admin portal</div>
                {adminNavigation.map((item) => {
                    const active = isActive(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                                "group flex h-[42px] items-center gap-3 rounded-[10px] py-[7px] pl-[7px] pr-2.5 text-sm font-medium leading-5 outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/15",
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
                        </Link>
                    );
                })}
            </nav>

            <div className="min-h-6 flex-1" />

            <div className="flex flex-col border-t border-line pt-3">
                <Link
                    href="/dashboard"
                    className="flex items-center gap-3 rounded-[10px] py-1.5 pl-[7px] pr-2.5 text-sm font-medium leading-5 text-ink-2 outline-none transition-colors hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/15"
                >
                    <span className="flex h-7 w-7 items-center justify-center text-ink-3">
                        <ArrowLeft className="h-[17px] w-[17px]" />
                    </span>
                    User dashboard
                </Link>
                <button
                    onClick={logout}
                    className="flex items-center gap-3 rounded-[10px] py-1 pl-[7px] pr-2.5 text-left text-sm font-medium leading-5 text-ink-2 outline-none transition-colors hover:text-danger focus-visible:ring-4 focus-visible:ring-brand/15"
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
