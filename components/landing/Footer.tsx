import Link from "next/link";
import { CHROME_STORE_URL } from "@/app/lib/constants";
import { Logo } from "@/components/dashboard/Sidebar";
import { cn } from "@/app/lib/utils";
import { wrap } from "./wrap";

const COLUMNS = [
    {
        title: "Product",
        links: [
            { label: "Features", href: "/#features" },
            { label: "How it works", href: "/#how-it-works" },
            { label: "Pricing", href: "/#pricing" },
            { label: "Chrome extension", href: CHROME_STORE_URL },
        ],
    },
    {
        title: "Help",
        links: [
            { label: "Questions", href: "/#faq" },
            { label: "Contact us", href: "/contact" },
        ],
    },
    {
        title: "The small print",
        links: [
            { label: "Privacy", href: "/privacy" },
            { label: "Terms", href: "/terms" },
        ],
    },
];

export function Footer() {
    return (
        <footer className="bg-white">
            <div className={cn(wrap, "py-16 lg:py-20")}>
                <div className="flex flex-col gap-14 lg:flex-row lg:justify-between">
                    <div className="max-w-[340px]">
                        <Logo />
                        <p className="mt-5 text-[17px] leading-[27px] text-ink-3">Your whole job search in one calm place, from first click to signed offer.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-x-14 gap-y-11 sm:grid-cols-3 lg:gap-x-24">
                        {COLUMNS.map((col) => (
                            <div key={col.title}>
                                <p className="text-base text-ink-4">{col.title}</p>
                                <ul className="mt-4 space-y-3.5">
                                    {col.links.map((l) => {
                                        const cls = "font-display text-[17px] font-medium text-ink hover:text-brand";
                                        return (
                                            <li key={l.label}>
                                                {l.href.startsWith("http") ? (
                                                    <a href={l.href} target="_blank" rel="noopener noreferrer" className={cls}>
                                                        {l.label}
                                                    </a>
                                                ) : l.href.startsWith("/#") ? (
                                                    <a href={l.href} className={cls}>
                                                        {l.label}
                                                    </a>
                                                ) : (
                                                    <Link href={l.href} className={cls}>
                                                        {l.label}
                                                    </Link>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>
                <p className="mt-16 border-t border-line pt-7 text-base text-ink-3">© {new Date().getFullYear()} Offerra</p>
            </div>
        </footer>
    );
}
