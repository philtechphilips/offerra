"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRef } from "react";
import { Bell, Briefcase, CalendarDays, FileText, LayoutGrid, Mic, PenLine, Search, Sparkles, UserRound } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { CompanyTile } from "./bits";
import { SectionTitle, useStepLoop } from "./shared";
import { wrap } from "./wrap";

const ROWS = [
    { company: "Paystack", role: "Senior Backend Engineer", next: "Interview Tuesday, 10:00", stage: "Interview", match: 94 },
    { company: "Flutterwave", role: "Platform Engineer", next: "Interview Wednesday, 14:30", stage: "Interview", match: 91 },
    { company: "Interswitch", role: "Cloud Engineer", next: "Waiting to hear back", stage: "Applied", match: 85 },
    { company: "Stripe", role: "Backend Engineer", next: "Follow up Friday", stage: "Applied", match: 76 },
    { company: "Moniepoint", role: "Backend Engineer", next: "Tailor your CV", stage: "Saved", match: 79 },
];

const STAGE: Record<string, string> = { Interview: "bg-violet-bg text-violet", Applied: "bg-brand-50 text-brand-deep", Saved: "bg-soft text-ink-3" };
const ICONS = [LayoutGrid, Briefcase, CalendarDays, Sparkles, FileText, Mic, PenLine, UserRound];
const BEATS = [2600, 1600, 5200, 1200];

/** The dashboard, live: a reply lands, the job moves to Interview and the numbers follow. */
export function Overview() {
    const ref = useRef<HTMLDivElement>(null);
    const step = useStepLoop(ref, BEATS, 2);
    const moved = step === 2;
    const told = step === 1 || step === 2;

    return (
        <section id="features" className="scroll-mt-16 pb-24 pt-20 lg:pb-36 lg:pt-32">
            <div className={wrap}>
                <div data-reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <SectionTitle>
                        Your whole search,
                        <br />
                        on one calm page.
                    </SectionTitle>
                    <p className="max-w-[380px] text-[18px] leading-[28px] text-ink-3 lg:pb-2">No spreadsheet, no forty open tabs. Open Offerra and see what’s moving and what to do next.</p>
                </div>

                <div data-reveal ref={ref} aria-hidden className="mt-12 rounded-[32px] bg-brand-50 p-3 sm:p-5 lg:mt-16">
                    <div className="flex overflow-hidden rounded-[22px] bg-white">
                        <div className="hidden w-[76px] shrink-0 flex-col items-center gap-2 border-r border-line py-6 md:flex">
                            {ICONS.map((Icon, i) => (
                                <span key={i} className={cn("flex h-11 w-11 items-center justify-center rounded-xl", i === 0 ? "bg-brand text-white" : "text-ink-4")}>
                                    <Icon className="h-5 w-5" />
                                </span>
                            ))}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex h-[68px] items-center justify-between border-b border-line px-5 sm:px-8">
                                <span className="flex h-11 w-full max-w-[320px] items-center gap-3 rounded-xl bg-soft px-4 text-base text-ink-4">
                                    <Search className="h-[18px] w-[18px]" />
                                    <span className="truncate">Search jobs and pages</span>
                                </span>
                                <span className="relative ml-4 text-ink-2">
                                    <Bell className="h-[22px] w-[22px]" />
                                    <motion.span animate={{ scale: told ? 1 : 0 }} className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-brand" />
                                </span>
                            </div>
                            <div className="px-5 pb-8 pt-8 sm:px-8 sm:pb-10">
                                <p className="font-display text-[30px] font-medium leading-9 tracking-[-0.035em] text-ink sm:text-[38px] sm:leading-[44px]">Good morning, Tolu.</p>
                                <div className="mt-7 grid grid-cols-2 border-y border-line lg:grid-cols-4">
                                    {[
                                        ["Jobs on the go", 24, 24, ""],
                                        ["Interviews", 5, 6, ""],
                                        ["Reply rate", 34, 38, "%"],
                                        ["Average match", 86, 86, "%"],
                                    ].map(([label, from, to, unit], i) => (
                                        <div key={label} className={cn("py-5", i % 2 === 1 && "border-l border-line pl-5", i > 1 && "border-t border-line lg:border-t-0", i > 0 && "lg:border-l lg:pl-7")}>
                                            <Ticker value={`${moved ? to : from}${unit}`} />
                                            <p className="mt-1 text-base text-ink-3">{label}</p>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_270px]">
                                    <div className="min-w-0">
                                        <p className="font-display text-[20px] font-medium tracking-[-0.02em] text-ink">Latest jobs</p>
                                        <ul className="mt-3 divide-y divide-line border-y border-line">
                                            {ROWS.map((row) => {
                                                const live = row.company === "Interswitch";
                                                const stage = live && moved ? "Interview" : row.stage;
                                                return (
                                                    <li key={row.company} className={cn("flex items-center gap-4 py-3.5 transition-colors duration-500", live && told && "bg-gradient-to-r from-transparent via-brand-50 to-transparent")}>
                                                        <CompanyTile name={row.company} size={40} />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-base font-medium leading-6 text-ink">{row.role}</p>
                                                            <p className="truncate text-[15px] text-ink-3">{row.company}</p>
                                                        </div>
                                                        <p className="hidden w-[210px] truncate text-[15px] text-ink-3 xl:block">{live && moved ? "They want to talk to you" : row.next}</p>
                                                        <span className="flex w-[88px] shrink-0">
                                                        <motion.span key={stage} initial={live ? { scale: 0.8, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} className={cn("shrink-0 rounded-lg px-2.5 py-1 text-[15px] font-medium", STAGE[stage])}>
                                                            {stage}
                                                        </motion.span>
                                                        </span>
                                                        <span className="hidden w-11 text-right text-base font-medium tabular-nums text-ink sm:block">{row.match}%</span>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                    <div className="hidden lg:block">
                                        <p className="font-display text-[20px] font-medium tracking-[-0.02em] text-ink">Coming up</p>
                                        <ul className="mt-4 space-y-4">
                                            {[
                                                ["22", "Paystack", "Tuesday, 10:00"],
                                                ["23", "Flutterwave", "Wednesday, 14:30"],
                                                ["28", "Andela", "Monday, 11:00"],
                                            ].map(([day, who, when], i) => (
                                                <li key={who} className="flex items-center gap-3.5">
                                                    <span className={cn("flex h-[52px] w-[52px] flex-col items-center justify-center rounded-[14px]", i === 0 ? "bg-brand text-white" : "bg-soft text-ink")}>
                                                        <span className={cn("text-sm leading-4", i === 0 ? "text-white/85" : "text-ink-3")}>Dec</span>
                                                        <span className="font-display text-[20px] font-medium leading-6">{day}</span>
                                                    </span>
                                                    <span>
                                                        <span className="block text-base font-medium leading-6 text-ink">{who}</span>
                                                        <span className="block text-[15px] text-ink-3">{when}</span>
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

/** A number that rolls up to its next value. */
function Ticker({ value }: { value: string }) {
    return (
        <span className="relative block h-[42px] overflow-hidden font-display text-[36px] font-medium leading-[42px] tracking-[-0.035em] text-ink">
            <AnimatePresence initial={false} mode="popLayout">
                <motion.span key={value} initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: -40 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="block">
                    {value}
                </motion.span>
            </AnimatePresence>
        </span>
    );
}
