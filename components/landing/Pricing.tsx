"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Check } from "lucide-react";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { useBillingEnabled } from "@/app/lib/useBillingEnabled";
import { PillLink, SectionTitle, StartButton, useStartHref } from "./shared";
import { wrap } from "./wrap";
import { Signature } from "./Signature";

const INCLUDED = ["Every job you want to track", "The Chrome extension", "A tailored CV for every job", "Cover letters and proposals", "Interview practice", "Signing documents", "How your search is going"];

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

export function Pricing() {
    const billingEnabled = useBillingEnabled();
    return (
        <section id="pricing" className="scroll-mt-16 py-24 lg:py-36">
            <div className={wrap}>
                {billingEnabled ? (
                    <>
                        <SectionTitle>
                            Pay for what you use.
                            <br />
                            Credits never expire.
                        </SectionTitle>
                        <PaidPlans />
                    </>
                ) : (
                    <OfferLetter />
                )}
            </div>
        </section>
    );
}

/** The price, written as the thing everyone here is after: an offer letter. */
function OfferLetter() {
    const ref = useRef<HTMLDivElement>(null);
    const seen = useInView(ref, { once: true, amount: 0.4 });
    return (
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,660px)] lg:gap-16">
            <div data-reveal className="lg:pt-4">
                <SectionTitle>
                    One offer.
                    <br />
                    No catch.
                </SectionTitle>
                <p className="mt-6 max-w-[360px] text-[18px] leading-[28px] text-ink-3">Offerra is in beta, so everything is free. You’ll hear from us well before that changes.</p>
            </div>
            <div data-reveal ref={ref} className="rounded-[30px] bg-brand p-3 sm:p-4">
                <article className="rounded-[20px] bg-white px-7 py-9 sm:px-12 sm:py-12">
                    <p className="text-[18px] leading-[30px] text-ink-2">Dear job seeker,</p>
                    <p className="mt-3 text-[18px] leading-[30px] text-ink-2">We’re pleased to offer you all of Offerra for</p>
                    <p className="mt-4 flex flex-wrap items-baseline gap-x-4">
                        <span className="font-display text-[96px] font-medium leading-[96px] tracking-[-0.06em] text-ink sm:text-[128px] sm:leading-[120px]">$0</span>
                        <span className="text-[20px] text-ink-3">a month</span>
                    </p>
                    <ul className="mt-8 grid gap-x-8 gap-y-3.5 border-t border-line pt-8 sm:grid-cols-2">
                        {INCLUDED.map((item) => (
                            <li key={item} className="flex items-start gap-3 text-[17px] leading-[25px] text-ink">
                                <Check className="mt-[3px] h-[19px] w-[19px] shrink-0 text-brand" strokeWidth={2.5} />
                                {item}
                            </li>
                        ))}
                    </ul>
                    <div className="mt-9 flex flex-col gap-7 border-t border-line pt-7 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <Signature name="The Offerra team" play={seen} delay={0.4} className="text-[46px] text-brand" />
                            <p className="text-base text-ink-3">No card, no credits, no limits.</p>
                        </div>
                        <StartButton>Accept the offer</StartButton>
                    </div>
                </article>
            </div>
        </div>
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
        <div className="mt-12">
            <div data-reveal className="flex">
                <div className="inline-flex gap-1 rounded-[15px] bg-soft p-1">
                    {(["USD", "NGN"] as const).map((c) => (
                        <button
                            key={c}
                            type="button"
                            onClick={() => setCurrency(c)}
                            className={cn(
                                "rounded-[11px] px-4 py-2.5 font-display text-base font-medium transition-colors",
                                currency === c ? "bg-brand text-white" : "text-ink-3 hover:text-ink"
                            )}
                        >
                            {c === "USD" ? "Dollars" : "Naira"}
                        </button>
                    ))}
                </div>
            </div>

            <div data-reveal-group className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
                {plans.map((plan) => (
                    <div
                        key={plan.id}
                        className={cn(
                            "flex flex-col rounded-[28px] border bg-white p-8",
                            plan.is_popular ? "border-2 border-brand" : "border-line-strong"
                        )}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-[22px] font-medium text-ink">{plan.name}</span>
                            {plan.is_popular && (
                                <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-[15px] font-medium text-brand-deep">Most popular</span>
                            )}
                        </div>
                        {plan.description && <p className="mt-1.5 text-base leading-6 text-ink-3">{plan.description}</p>}
                        <div className="mt-5 flex items-baseline gap-2">
                            <span className="font-display text-[52px] font-medium leading-[56px] tracking-[-0.045em] text-ink">{price(plan)}</span>
                            <span className="text-base text-ink-3">{plan.credits.toLocaleString()} credits</span>
                        </div>
                        <ul className="mt-6 flex-1 space-y-3 border-t border-line-strong pt-6 text-[17px] leading-[25px] text-ink-2">
                            {(plan.features ?? []).map((f) => (
                                <li key={f} className="flex items-start gap-2.5">
                                    <Check className="mt-1 h-[18px] w-[18px] shrink-0 text-brand" />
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
