"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { useBillingEnabled } from "@/app/lib/useBillingEnabled";
import { Logo } from "@/components/dashboard/Sidebar";
import { CheckItem, PillLink, SectionChip, SectionTitle, useStartHref } from "./shared";

const PACKAGE = [
    "Unlimited job tracking",
    "Chrome extension and AI auto-fill",
    "AI CV tailoring",
    "Cover letters and proposals",
    "Interview practice",
    "Gmail sync (coming soon)",
    "DocSign Pro",
    "Search analytics",
];

interface Plan {
    id: string;
    name: string;
    description?: string;
    price_usd: number;
    price_ngn: number;
    credits: number;
    features?: string[];
    is_popular: boolean;
    btn_text?: string;
}

function Signature() {
    return (
        <svg viewBox="0 0 118 26" fill="none" className="h-[26px] w-[118px]" aria-hidden>
            <path
                d="M2 23c5-9 9-16 12-16s1 14 5 14 6-16 10-16 2 14 6 14 5-12 9-12 3 10 7 10 8-9 14-10 12-1 17 1 12 5 19 3 11-7 12-9"
                stroke="#0B0B0D"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export function Pricing() {
    const billingEnabled = useBillingEnabled();

    return (
        <section id="pricing" className="scroll-mt-20 bg-[#EDF0FC] px-4 py-20 sm:px-6 lg:py-[120px]">
            <div data-reveal-group className="mx-auto flex max-w-[600px] flex-col items-center gap-5 text-center">
                <SectionChip>Pricing</SectionChip>
                <SectionTitle>{billingEnabled ? "Simple, fair pricing." : "One offer. No catch."}</SectionTitle>
            </div>

            {billingEnabled ? <PaidPlans /> : <OfferLetter />}
        </section>
    );
}

function OfferLetter() {
    const startHref = useStartHref();

    return (
        <>
            <article data-reveal className="mx-auto mt-10 max-w-[820px] rounded-3xl border border-[#E7E7EF] bg-white px-6 pb-12 pt-10 sm:px-14 sm:pt-12">
                <header className="flex items-start justify-between gap-4 border-b border-[#E7E7EF] pb-7">
                    <Logo />
                    <div className="text-right font-mono">
                        <div className="text-xs font-medium uppercase leading-4 tracking-[0.06em] text-brand">Offer letter</div>
                        <div className="mt-0.5 text-[13px] leading-[18px] text-[#8A8B95]">Ref. OFR-BETA-01</div>
                    </div>
                </header>

                <div className="relative pt-7">
                    <p className="text-lg leading-7 text-[#2E2F35]">Dear job seeker,</p>
                    <p className="mt-3.5 text-[17px] leading-7 text-[#2E2F35] sm:text-lg">
                        We’re pleased to offer you every Offerra feature — tracking, CV tailoring, cover letters, interview
                        practice and DocSign — for
                    </p>
                    <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-1">
                        <span className="text-[72px] font-medium leading-[72px] tracking-[-0.05em] text-[#0B0B0D] sm:text-[88px] sm:leading-[88px]">$0</span>
                        <span className="pb-2 text-[17px] leading-[26px] text-[#55565D] sm:text-lg">a month, for as long as we’re in beta.</span>
                    </div>

                    {/* Stamp */}
                    <div
                        aria-hidden
                        className="absolute right-0 top-[150px] hidden rotate-[8deg] flex-col items-center rounded-xl border-2 border-brand px-4 py-2 font-mono text-brand sm:flex"
                    >
                        <span className="text-xl font-bold leading-6 tracking-[0.08em]">FREE</span>
                        <span className="text-xs font-medium leading-[14px] tracking-[0.08em]">DURING BETA</span>
                    </div>

                    <div className="mt-8 font-mono text-xs font-medium uppercase leading-4 tracking-[0.06em] text-[#8A8B95]">
                        Your package includes
                    </div>
                    <ul className="mt-3.5 grid grid-cols-1 gap-x-8 gap-y-3 text-base leading-6 text-[#2E2F35] sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-4">
                        {PACKAGE.map((item) => (
                            <CheckItem key={item}>{item}</CheckItem>
                        ))}
                    </ul>
                </div>

                <footer className="mt-9 flex flex-col gap-6 border-t border-[#E7E7EF] pt-7 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <Signature />
                        <div className="mt-1 text-[15px] font-medium leading-[22px] text-[#0B0B0D]">The Offerra team</div>
                        <div className="mt-1 text-sm leading-5 text-[#55565D]">No card, no credits, no caps.</div>
                    </div>
                    <PillLink href={startHref} iconAfter={ArrowRight}>
                        {startHref === "/dashboard" ? "Open dashboard" : "Accept offer"}
                    </PillLink>
                </footer>
            </article>
            <p data-reveal className="mt-10 text-center text-[15px] leading-[22px] text-[#55565D]">
                We’ll give you plenty of notice before pricing ever changes.
            </p>
        </>
    );
}

function PaidPlans() {
    const startHref = useStartHref();
    const [plans, setPlans] = useState<Plan[]>([]);
    const [currency, setCurrency] = useState<"USD" | "NGN">("USD");

    useEffect(() => {
        api.get("/plans")
            .then((res) => {
                const list: Plan[] = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.data) ? res.data.data : [];
                setPlans([...list].sort((a, b) => a.price_usd - b.price_usd));
            })
            .catch((err) => console.error("Failed to fetch plans", err));

        fetch("https://ipapi.co/json/")
            .then((res) => res.json())
            .then((data) => data.country_code === "NG" && setCurrency("NGN"))
            .catch(() => {});
    }, []);

    const price = (p: Plan) =>
        `${currency === "USD" ? "$" : "₦"}${Math.round(currency === "USD" ? p.price_usd : p.price_ngn).toLocaleString()}`;

    return (
        <div className="mx-auto mt-10 max-w-[1080px]">
            <div data-reveal className="flex justify-center">
                <div className="inline-flex gap-0.5 rounded-full bg-white p-1">
                    {(["USD", "NGN"] as const).map((c) => (
                        <button
                            key={c}
                            type="button"
                            onClick={() => setCurrency(c)}
                            className={cn(
                                "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                                currency === c ? "bg-[#0B0B0D] text-white" : "text-[#55565D] hover:text-[#0B0B0D]"
                            )}
                        >
                            {c === "USD" ? "Global · $" : "Nigeria · ₦"}
                        </button>
                    ))}
                </div>
            </div>

            <div data-reveal-group className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
                {plans.map((plan) => (
                    <div
                        key={plan.id}
                        className={cn(
                            "flex flex-col rounded-3xl border bg-white p-7",
                            plan.is_popular ? "border-[1.5px] border-brand" : "border-[#E7E7EF]"
                        )}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-lg font-medium text-[#0B0B0D]">{plan.name}</span>
                            {plan.is_popular && (
                                <span className="rounded-full bg-[#DDE5FF] px-2.5 py-1 text-xs font-medium text-[#1B3FC7]">Most popular</span>
                            )}
                        </div>
                        {plan.description && <p className="mt-1.5 text-sm leading-5 text-[#55565D]">{plan.description}</p>}
                        <div className="mt-5 flex items-baseline gap-2">
                            <span className="text-[44px] font-medium leading-[48px] tracking-[-0.04em] text-[#0B0B0D]">{price(plan)}</span>
                            <span className="text-sm text-[#55565D]">{plan.credits.toLocaleString()} credits</span>
                        </div>
                        <ul className="mt-6 flex-1 space-y-3 border-t border-[#E7E7EF] pt-6 text-[15px] leading-[22px] text-[#2E2F35]">
                            {(plan.features ?? []).map((f) => (
                                <li key={f} className="flex items-start gap-2.5">
                                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                                    {f}
                                </li>
                            ))}
                        </ul>
                        <PillLink href={startHref} tone={plan.is_popular ? "blue" : "outline"} className="mt-7 w-full">
                            {plan.btn_text || "Get started"}
                        </PillLink>
                    </div>
                ))}
            </div>
        </div>
    );
}
