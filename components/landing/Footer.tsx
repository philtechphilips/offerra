"use client";

import Link from "next/link";
import { CHROME_STORE_URL } from "@/app/lib/constants";
import { useBillingEnabled } from "@/app/lib/useBillingEnabled";
import { Logo } from "@/components/dashboard/Sidebar";

const COLUMNS = [
    {
        title: "Product",
        links: [
            { label: "Features", href: "/#features" },
            { label: "Chrome extension", href: CHROME_STORE_URL, external: true },
            { label: "How it works", href: "/#how-it-works" },
            { label: "Pricing", href: "/#pricing" },
        ],
    },
    {
        title: "Resources",
        links: [
            { label: "FAQ", href: "/#faq" },
            { label: "Contact", href: "/contact" },
        ],
    },
    {
        title: "Legal",
        links: [
            { label: "Privacy", href: "/privacy" },
            { label: "Terms", href: "/terms" },
        ],
    },
];

export function Footer() {
    const billingEnabled = useBillingEnabled();

    return (
        <footer className="overflow-hidden border-t border-[#EDEDF0] bg-white px-4 pt-14 sm:px-6 sm:pt-16">
            <div className="mx-auto max-w-[1200px]">
                <div data-reveal-group className="flex flex-col gap-12 lg:flex-row lg:justify-between">
                    <div className="max-w-[340px] space-y-5">
                        <Logo />
                        <p className="text-base leading-[25px] text-[#55565D]">
                            The calm command center for your job search — from first click to signed offer.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-x-16 gap-y-10 sm:grid-cols-3 lg:gap-x-[88px]">
                        {COLUMNS.map((col) => (
                            <div key={col.title}>
                                <div className="text-sm font-medium leading-5 text-[#8A8B95]">{col.title}</div>
                                <ul className="mt-3.5 space-y-3.5">
                                    {col.links.map((l) => (
                                        <li key={l.label}>
                                            {"external" in l && l.external ? (
                                                <a
                                                    href={l.href}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-[15px] font-medium leading-[22px] text-[#0B0B0D] hover:text-brand"
                                                >
                                                    {l.label}
                                                </a>
                                            ) : l.href.startsWith("/#") ? (
                                                <a href={l.href} className="text-[15px] font-medium leading-[22px] text-[#0B0B0D] hover:text-brand">
                                                    {l.label}
                                                </a>
                                            ) : (
                                                <Link href={l.href} className="text-[15px] font-medium leading-[22px] text-[#0B0B0D] hover:text-brand">
                                                    {l.label}
                                                </Link>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-14 flex flex-col gap-2 text-sm leading-5 text-[#55565D] sm:flex-row sm:justify-between">
                    <span>© {new Date().getFullYear()} Offerra AI. All rights reserved.</span>
                    {billingEnabled === false && <span>Free during beta · No credit card needed</span>}
                </div>
            </div>

            {/* Oversized wordmark, cropped by the bottom of the page */}
            <div aria-hidden data-reveal className="mx-auto mt-16 h-[13vw] max-h-[220px] max-w-[1200px] select-none overflow-hidden">
                <div className="wordmark whitespace-nowrap text-center text-[21vw] leading-[0.8] text-[#EEF1FE]! min-[1440px]:text-[300px]">
                    Offerra<span className="text-[#DDE5FF]">.</span>
                </div>
            </div>
        </footer>
    );
}
