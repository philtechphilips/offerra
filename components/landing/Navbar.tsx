"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { useAuthStore } from "@/app/store/authStore";
import { Logo } from "@/components/dashboard/Sidebar";
import { ChromeButton, useHydrated } from "./shared";

const LINKS = [
    { label: "Features", href: "/#features" },
    { label: "Extension", href: "/#extension" },
    { label: "How it works", href: "/#how-it-works" },
    { label: "Pricing", href: "/#pricing" },
    { label: "FAQ", href: "/#faq" },
];

export function Navbar() {
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const hydrated = useHydrated();
    const signedIn = hydrated && isLoggedIn;
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open]);

    const account = signedIn ? { label: "Dashboard", href: "/dashboard" } : { label: "Log in", href: "/login" };
    const pillShadow = scrolled ? "shadow-[0_8px_24px_-12px_rgba(11,11,13,0.18)]" : "";

    return (
        <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:pt-[17px]">
            <nav aria-label="Main" className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 lg:justify-center">
                <div className={cn("flex h-[53px] items-center rounded-full border border-[#E6E5E0] bg-white px-[18px] transition-shadow", pillShadow)}>
                    <Logo />
                </div>

                <div className={cn("hidden h-[50px] items-center gap-0.5 rounded-full border border-[#E6E5E0] bg-white p-1.5 transition-shadow lg:flex", pillShadow)}>
                    {LINKS.map((l) => (
                        <a
                            key={l.href}
                            href={l.href}
                            className="rounded-full px-3.5 py-2 text-[15px] font-medium leading-5 text-[#2E2F35] transition-colors hover:bg-[#F3F3F6] hover:text-[#0B0B0D]"
                        >
                            {l.label}
                        </a>
                    ))}
                    <span className="mx-px h-[18px] w-px bg-[#D6D5CF]" aria-hidden />
                    <Link
                        href={account.href}
                        className="rounded-full px-3.5 py-2 text-[15px] font-medium leading-5 text-[#2E2F35] transition-colors hover:bg-[#F3F3F6] hover:text-[#0B0B0D]"
                    >
                        {account.label}
                    </Link>
                </div>

                <ChromeButton tone="dark" size="sm" className={cn("hidden lg:inline-flex", pillShadow)} />

                <button
                    type="button"
                    aria-label={open ? "Close menu" : "Open menu"}
                    aria-expanded={open}
                    aria-controls="mobile-menu"
                    onClick={() => setOpen((o) => !o)}
                    className={cn(
                        "flex h-[50px] w-[50px] items-center justify-center rounded-full border border-[#E6E5E0] bg-white text-[#0B0B0D] lg:hidden",
                        pillShadow
                    )}
                >
                    {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
            </nav>

            {open && (
                <div
                    id="mobile-menu"
                    className="mx-auto mt-2 max-w-[1200px] rounded-3xl border border-[#E6E5E0] bg-white p-2 shadow-[0_24px_48px_-24px_rgba(11,11,13,0.25)] lg:hidden"
                >
                    {LINKS.map((l) => (
                        <a
                            key={l.href}
                            href={l.href}
                            onClick={() => setOpen(false)}
                            className="block rounded-2xl px-4 py-3 text-base font-medium text-[#2E2F35] hover:bg-[#F7F7FA]"
                        >
                            {l.label}
                        </a>
                    ))}
                    <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#EDEDF0] pt-3">
                        <Link
                            href={account.href}
                            onClick={() => setOpen(false)}
                            className="flex h-12 items-center justify-center rounded-full border border-[#D6D5CF] text-[15px] font-medium text-[#0B0B0D]"
                        >
                            {account.label}
                        </Link>
                        <ChromeButton tone="dark" size="sm" className="h-12 w-full" />
                    </div>
                </div>
            )}
        </header>
    );
}
