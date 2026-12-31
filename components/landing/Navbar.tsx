"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { useAuthStore } from "@/app/store/authStore";
import { Logo } from "@/components/dashboard/Sidebar";
import { ChromeButton, useHydrated } from "./shared";
import { wrap } from "./wrap";

const LINKS = [
    { label: "Features", href: "/#features" },
    { label: "How it works", href: "/#how-it-works" },
    { label: "Practice", href: "/#practice" },
    { label: "Pricing", href: "/#pricing" },
    { label: "FAQ", href: "/#faq" },
];

const link = "rounded-[10px] px-3.5 py-2 font-display text-base font-medium text-ink-2 outline-none transition-colors hover:text-brand focus-visible:ring-4 focus-visible:ring-brand/20";

export function Navbar() {
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const signedIn = useHydrated() && isLoggedIn;
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open]);

    const account = signedIn ? { label: "Your dashboard", href: "/dashboard" } : { label: "Log in", href: "/login" };

    return (
        <header className={cn("fixed inset-x-0 top-0 z-50 border-b bg-white transition-colors duration-300", scrolled || open ? "border-line" : "border-transparent")}>
            <nav aria-label="Main" className={cn(wrap, "flex h-[72px] items-center justify-between lg:h-[80px]")}>
                <Logo />
                <div className="hidden items-center lg:flex">
                    {LINKS.map((l) => (
                        <a key={l.href} href={l.href} className={link}>
                            {l.label}
                        </a>
                    ))}
                </div>
                <div className="hidden items-center gap-2 lg:flex">
                    <Link href={account.href} className={cn(link, "text-ink")}>
                        {account.label}
                    </Link>
                    <ChromeButton tone="blue" size="sm" />
                </div>
                <button
                    type="button"
                    aria-label={open ? "Close menu" : "Open menu"}
                    aria-expanded={open}
                    aria-controls="mobile-menu"
                    onClick={() => setOpen((o) => !o)}
                    className="-mr-2 flex h-11 w-11 items-center justify-center rounded-xl text-ink outline-none focus-visible:ring-4 focus-visible:ring-brand/20 lg:hidden"
                >
                    {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>
            </nav>

            {open && (
                <div id="mobile-menu" className="h-[calc(100dvh-72px)] overflow-y-auto border-t border-line bg-white px-5 pb-8 pt-4 lg:hidden">
                    {LINKS.map((l) => (
                        <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block border-b border-line py-5 font-display text-[26px] font-medium leading-8 tracking-[-0.025em] text-ink">
                            {l.label}
                        </a>
                    ))}
                    <div className="mt-7 grid gap-3">
                        <ChromeButton tone="blue" className="w-full" />
                        <Link href={account.href} onClick={() => setOpen(false)} className="flex h-[54px] items-center justify-center rounded-[14px] border border-line-strong font-display text-[17px] font-medium text-ink">
                            {account.label}
                        </Link>
                    </div>
                </div>
            )}
        </header>
    );
}
