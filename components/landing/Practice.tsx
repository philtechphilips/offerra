"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { clock } from "@/app/lib/practice";
import { SectionTitle, StartButton, useStepLoop } from "./shared";
import { wrap } from "./wrap";

const STAR = [
    ["Situation", "Customers were sometimes charged twice when their network dropped."],
    ["Task", "Make sure one payment could only ever happen once."],
    ["Action", "Stored a key with every request, in the same transaction as the ledger entry."],
    ["Result", "A repeat returned the first answer instead of moving the money again."],
];
const NEXT = ["Tell me about a time a release went wrong.", "Why payments, and why now?", "You haven’t used Kubernetes. How would you get up to speed?"];
/** Heights of the sound wave, fixed so the server and the browser draw the same one. */
const WAVE = Array.from({ length: 64 }, (_, i) => Math.round(18 + 82 * Math.abs(Math.sin(i * 0.53) * Math.cos(i * 0.21 + 0.6))));

/** Someone answering out loud: the wave fills as they talk, and each part of the answer is ticked off. */
export function Practice() {
    const ref = useRef<HTMLDivElement>(null);
    const reduced = useReducedMotion();
    const step = useStepLoop(ref, [1800, 2000, 2000, 2000, 3600], 4);
    const [seconds, setSeconds] = useState(84);

    useEffect(() => {
        if (reduced) return;
        const from = step === 0 ? 0 : step * 21;
        if (step === 4) return;
        const started = Date.now();
        const timer = setInterval(() => setSeconds(from + Math.min(21, ((Date.now() - started) / 2000) * 21)), 100);
        return () => clearInterval(timer);
    }, [step, reduced]);

    const talked = Math.min(1, seconds / 84);

    return (
        <section id="practice" className="scroll-mt-16 bg-night py-24 text-white lg:py-36">
            <div className={wrap}>
                <div data-reveal className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
                    <SectionTitle className="text-white">
                        Walk in
                        <br />
                        already rehearsed.
                    </SectionTitle>
                    <div className="max-w-[400px] lg:pb-2">
                        <p className="text-[18px] leading-[28px] text-white/80">Offerra writes the questions this team is likely to ask you, with answers from your own work. Say yours out loud, listen back, and go again.</p>
                    </div>
                </div>

                <div ref={ref} aria-hidden className="mt-16 grid gap-12 border-t border-white/18 pt-12 lg:mt-20 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-20 lg:pt-16">
                    <div data-reveal className="min-w-0">
                        <p className="text-[17px] text-white/75">Question 1 of 18</p>
                        <p className="mt-4 max-w-[720px] font-display text-[32px] font-medium leading-[39px] tracking-[-0.035em] sm:text-[46px] sm:leading-[54px]">How would you make sure a payment never goes through twice?</p>
                        <div className="mt-10 flex items-center gap-5 sm:gap-6">
                            <span className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand sm:h-[72px] sm:w-[72px]">
                                {!reduced && step < 4 && <motion.span className="absolute inset-0 rounded-full border-2 border-brand" animate={{ scale: [1, 1.5], opacity: [0.9, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }} />}
                                <Mic className="relative h-7 w-7" />
                            </span>
                            <div className="flex h-16 min-w-0 flex-1 items-center gap-[3px] sm:gap-1">
                                {WAVE.map((h, i) => (
                                    <span key={i} style={{ height: `${h}%` }} className={cn("min-w-0 flex-1 rounded-full transition-colors duration-200", i / WAVE.length < talked ? "bg-brand-300" : "bg-white/18", i % 2 === 1 && "max-sm:hidden")} />
                                ))}
                            </div>
                            <span className="w-14 text-right text-[21px] font-medium tabular-nums">{clock(seconds)}</span>
                        </div>
                        <dl className="mt-11 divide-y divide-white/14 border-y border-white/14">
                            {STAR.map(([label, text], i) => (
                                <div key={label} className={cn("grid gap-1.5 py-5 transition-opacity duration-500 sm:grid-cols-[130px_minmax(0,1fr)]", step > i || step === 4 ? "opacity-100" : "opacity-35")}>
                                    <dt className="text-[17px] font-medium leading-[27px] text-brand-300">{label}</dt>
                                    <dd className="text-[17px] leading-[27px]">{text}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                    <div data-reveal>
                        <p className="font-display text-[72px] font-medium leading-none tracking-[-0.05em]">78%</p>
                        <p className="mt-3 text-[18px] text-white/80">ready for Paystack</p>
                        <div className="mt-6 h-2.5 overflow-hidden rounded-full bg-white/15">
                            <motion.div initial={{ width: "20%" }} whileInView={{ width: "78%" }} viewport={{ once: true }} transition={{ duration: 1.4, delay: 0.3, ease: [0.22, 1, 0.36, 1] }} className="h-full rounded-full bg-brand-300" />
                        </div>
                        <p className="mt-12 text-[17px] text-white/75">Up next</p>
                        <ul className="mt-3 divide-y divide-white/14">
                            {NEXT.map((q) => (
                                <li key={q} className="py-4 text-[18px] leading-[27px] first:pt-1">
                                    {q}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
                <div data-reveal className="mt-14">
                    <StartButton tone="white">Practise for free</StartButton>
                </div>
            </div>
        </section>
    );
}
