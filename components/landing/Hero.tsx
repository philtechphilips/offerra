"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { CompanyTile } from "./bits";
import { ChromeButton, StartButton } from "./shared";
import { wrap } from "./wrap";
import { Signature } from "./Signature";

const ease = [0.22, 1, 0.36, 1] as const;

type Ticket = { company: string; role: string; match: number; note?: string; date?: string };

const SAVED: Ticket[] = [{ company: "Moniepoint", role: "Backend Engineer", match: 79 }];
const APPLIED: Ticket[] = [
    { company: "Stripe", role: "Backend Engineer", match: 76, note: "Follow up Friday" },
    { company: "Interswitch", role: "Cloud Engineer", match: 85 },
];

const LOG = [
    ["Saved from LinkedIn", "2 Dec"],
    ["CV tailored to 92%", "2 Dec"],
    ["Applied", "3 Dec"],
    ["Interviews", "10 to 18 Dec"],
    ["Offer signed", "30 Dec"],
];

/**
 * The page opens on the job board itself: four columns that climb like steps to a signed offer. Each
 * one ends on a whole card and they all stand on the same line.
 */
export function Hero() {
    return (
        <section className="overflow-hidden pt-[72px] lg:pt-[80px]">
            <div className={cn(wrap, "relative")}>
                <div data-rise-group className="pt-12 sm:pt-16 lg:absolute lg:left-8 lg:top-0 xl:left-0 lg:z-10 lg:max-w-[700px] lg:pt-[76px]">
                    <h1 className="font-display text-[46px] font-medium leading-[49px] tracking-[-0.045em] text-ink sm:text-[68px] sm:leading-[71px] xl:text-[80px] xl:leading-[83px]">
                        From first click
                        <br />
                        to signed offer.
                    </h1>
                    <p className="mt-6 max-w-[540px] text-[18px] lg:max-w-[440px] xl:max-w-[540px] leading-[28px] text-ink-3 lg:mt-7 lg:text-[20px] lg:leading-[31px]">
                        Offerra saves every job you look at, tailors your CV for each role and gets you ready for the interview.
                    </p>
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:mt-9">
                        <StartButton />
                        <ChromeButton />
                    </div>
                </div>

                <div className="mt-14 lg:mt-0 lg:pt-10">
                    <div className="-mx-5 flex snap-x scroll-px-5 items-start gap-3.5 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-4 lg:items-end lg:gap-4 lg:overflow-visible lg:px-0">
                        <Lane name="Saved" count={6} delay={0}>
                            {SAVED.map((t) => (
                                <TicketCard key={t.company} {...t} />
                            ))}
                            <More>5 more saved</More>
                        </Lane>
                        <Lane name="Applied" count={12} delay={0.12}>
                            {APPLIED.map((t) => (
                                <TicketCard key={t.company} {...t} />
                            ))}
                            <More>10 more applied</More>
                        </Lane>
                        <Lane name="Interview" count={5} delay={0.24}>
                            <TicketCard company="Paystack" role="Senior Backend Engineer" match={94} date="Tuesday, 10:00" />
                            <Ready />
                            <TicketCard company="Flutterwave" role="Platform Engineer" match={91} date="Wednesday, 14:30" />
                            <More>3 more this month</More>
                        </Lane>
                        <OfferLane />
                    </div>
                </div>
            </div>
            <p className={cn(wrap, "pb-4 pt-8 text-base text-ink-3")}>Works on LinkedIn, Indeed, Greenhouse, Upwork and 50+ other job boards.</p>
        </section>
    );
}

function Lane({ name, count, delay, children }: { name: string; count: number; delay: number; children: React.ReactNode }) {
    const reduced = useReducedMotion();
    return (
        <motion.div
            initial={reduced ? false : { opacity: 0, y: 90 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.15 + delay, ease }}
            className="flex w-[272px] shrink-0 snap-start flex-col gap-2.5 rounded-[26px] bg-soft p-3 lg:w-auto lg:min-w-0"
        >
            <LaneHead name={name} count={count} />
            {children}
        </motion.div>
    );
}

function LaneHead({ name, count, light }: { name: string; count: number; light?: boolean }) {
    return (
        <p className={cn("flex items-baseline gap-2 px-2 pb-1 pt-1.5 font-display text-[18px] font-medium", light ? "text-white" : "text-ink")}>
            {name}
            <span className={cn("text-base", light ? "text-white/75" : "text-ink-4")}>{count}</span>
        </p>
    );
}

function TicketCard({ company, role, match, note, date }: Ticket) {
    return (
        <div className="rounded-[18px] bg-white p-4">
            <div className="flex items-center gap-3">
                <CompanyTile name={company} />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-medium leading-5 text-ink">{company}</p>
                    <p className="truncate text-[15px] leading-[21px] text-ink-3">{role}</p>
                </div>
            </div>
            <p className="mt-3 flex items-center justify-between text-[15px]">
                <span className={cn(note ? "font-medium text-warn" : date ? "font-medium text-ink" : "text-ink-3")}>{note ?? date ?? "CV match"}</span>
                <span className="font-medium tabular-nums text-brand">{match}%</span>
            </p>
        </div>
    );
}

function More({ children }: { children: React.ReactNode }) {
    return <p className="px-2 pb-1.5 pt-1 text-[15px] text-ink-3">{children}</p>;
}

function Ready() {
    const reduced = useReducedMotion();
    const r = 26;
    const length = 2 * Math.PI * r;
    return (
        <div className="rounded-[18px] bg-night p-4 text-white">
            <div className="flex items-center gap-4">
                <svg viewBox="0 0 64 64" className="h-16 w-16 shrink-0 -rotate-90" aria-hidden>
                    <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="6" />
                    <motion.circle
                        cx="32"
                        cy="32"
                        r={r}
                        fill="none"
                        stroke="#9FB4FF"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={length}
                        initial={{ strokeDashoffset: reduced ? length * 0.22 : length }}
                        animate={{ strokeDashoffset: length * 0.22 }}
                        transition={{ duration: 1.6, delay: 0.9, ease }}
                    />
                </svg>
                <div>
                    <p className="font-display text-[26px] font-medium leading-8 tracking-[-0.03em]">78%</p>
                    <p className="text-[15px] leading-5 text-white/80">ready for Paystack</p>
                </div>
            </div>
            <p className="mt-3.5 rounded-xl bg-white/10 px-3.5 py-2.5 text-[15px] leading-[21px]">18 likely questions, 14 rehearsed</p>
        </div>
    );
}

function OfferLane() {
    const reduced = useReducedMotion();
    return (
        <motion.div
            initial={reduced ? false : { opacity: 0, y: 90 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.51, ease }}
            className="flex w-[290px] shrink-0 snap-start flex-col rounded-[26px] bg-brand p-3 text-white lg:w-auto lg:min-w-0"
        >
            <LaneHead name="Offer" count={1} light />
            <div className="mt-2.5 rounded-[18px] bg-white p-5 text-ink">
                <div className="flex items-center gap-3">
                    <CompanyTile name="Shopify" size={40} />
                    <div>
                        <p className="text-base font-medium leading-5">Shopify</p>
                        <p className="text-[15px] leading-[21px] text-ink-3">Offer letter</p>
                    </div>
                </div>
                <p className="mt-5 text-[17px] leading-[26px]">We’d love you to join us as a Full-stack Engineer.</p>
                <dl className="mt-4 space-y-2 border-t border-line pt-4 text-[15px]">
                    <div className="flex justify-between">
                        <dt className="text-ink-3">Start</dt>
                        <dd className="font-medium">11 January</dd>
                    </div>
                    <div className="flex justify-between">
                        <dt className="text-ink-3">Contract</dt>
                        <dd className="font-medium">Full-time</dd>
                    </div>
                </dl>
                <Signature name="Tolu Adeyemi" delay={1.5} className="mt-3 text-[54px] text-brand lg:max-xl:text-[42px]" />
                <div className="flex items-center justify-between border-t border-line-strong pt-3">
                    <span className="text-[15px] text-ink-3">Tolu Adeyemi</span>
                    <motion.span
                        initial={reduced ? false : { opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 3.1, type: "spring", stiffness: 380, damping: 22 }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-ok-bg px-2.5 py-1 text-[15px] font-medium text-ok"
                    >
                        <Check className="h-4 w-4" strokeWidth={2.6} />
                        Signed
                    </motion.span>
                </div>
            </div>
            <ol className="px-2 pt-5">
                {LOG.map(([what, when], i) => (
                    <li key={what} className="relative flex justify-between pb-4 pl-6 text-[15px] leading-5 last:pb-0">
                        {i < LOG.length - 1 && <span aria-hidden className="absolute bottom-0 left-[4.5px] top-3 w-px bg-white/35" />}
                        <span aria-hidden className={cn("absolute left-0 top-[5px] h-2.5 w-2.5 rounded-full", i === LOG.length - 1 ? "bg-white" : "bg-brand-300")} />
                        <span className={cn(i === LOG.length - 1 && "font-medium")}>{what}</span>
                        <span className="shrink-0 whitespace-nowrap pl-2 text-white/80">{when}</span>
                    </li>
                ))}
            </ol>
            <div className="mt-6 rounded-[18px] bg-white/14 px-5 py-4">
                <p className="font-display text-[40px] font-medium leading-[44px] tracking-[-0.04em]">28 days</p>
                <p className="mt-0.5 text-[15px] leading-[21px] text-white/90">from first click to signed offer</p>
            </div>
        </motion.div>
    );
}
