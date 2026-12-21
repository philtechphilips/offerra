"use client";

import { useRef } from "react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Check, Download, Lock, Sparkles } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { SectionChip, SectionTitle, useStepLoop } from "./shared";

/*
 * Figma prototype "How it works / Route": Step 1 → 1–2 → 2 → 2–3 → 3, then back to 1.
 * Each value is that step's 0.5s smart-animate plus its "after delay" (1.8s, 0.01s, 1.8s, 0.01s, 2.4s).
 */
const ROUTE_STEPS = [2250, 510, 2300, 510, 2900];

/** How far along the route each step is: 0 = Detect, 1 = Tailor, 2 = Land. */
const REACHED = [0, 0, 1, 1, 2];
/** Which card is highlighted; none while the line is travelling between them. */
const ACTIVE = [0, -1, 1, -1, 2];

const EASE = [0.42, 0, 0.58, 1] as const;

function StepCard({
    label,
    title,
    body,
    active,
    lit,
    children,
}: {
    label: string;
    title: string;
    body: string;
    active: boolean;
    lit: boolean;
    children: ReactNode;
}) {
    return (
        <div
            className={cn(
                "rounded-[20px] bg-white p-[22px] transition-shadow duration-500 ease-in-out",
                active ? "shadow-[inset_0_0_0_1.5px_#2350F0]" : "shadow-[inset_0_0_0_1px_#E7E7EF]"
            )}
        >
            <div
                className={cn(
                    "font-mono text-xs font-medium uppercase leading-4 tracking-[0.04em] transition-colors duration-500",
                    lit ? "text-brand" : "text-[#8A8B95]"
                )}
            >
                {label}
            </div>
            <h3 className="mt-3 text-[22px] font-medium leading-7 tracking-[-0.015em] text-[#0B0B0D]">{title}</h3>
            <p className="mt-3 text-[15px] leading-[23px] text-[#5B5C63]">{body}</p>
            <div className="mt-3.5 flex h-10 items-center gap-2 rounded-xl bg-[#F3F3F8] px-3">{children}</div>
        </div>
    );
}

function Node({ left, top, filled, halo, children }: { left: string; top: string; filled: boolean; halo: boolean; children: ReactNode }) {
    return (
        <div className="absolute" style={{ left, top }}>
            <span
                className={cn(
                    "absolute left-0 top-0 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E3E8FD] transition-[opacity,scale] duration-500 ease-in-out",
                    halo ? "scale-100 opacity-100" : "scale-[0.6] opacity-0"
                )}
            />
            <span
                className={cn(
                    "absolute left-0 top-0 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-colors duration-500 ease-in-out",
                    filled ? "border-brand bg-brand text-white" : "border-[#C9D3FB] bg-white text-[#7C93F5]"
                )}
            >
                {children}
            </span>
        </div>
    );
}

export function HowItWorks() {
    const ref = useRef<HTMLDivElement>(null);
    const step = useStepLoop(ref, ROUTE_STEPS);
    const reached = REACHED[step];
    const active = ACTIVE[step];

    // The drawn (solid blue) part of each leg of the route: half way during 1–2 and 2–3, as in Figma.
    const legA = step === 0 ? 0 : step === 1 ? 0.5 : 1;
    const legB = step <= 2 ? 0 : step === 3 ? 0.5 : 1;
    const blue = "#2350F0";
    const pale = "#C9D3FB";

    const steps = [
        <StepCard
            key="1"
            active={active === 0}
            lit={reached >= 0}
            label="01 · Detect"
            title="Add the extension"
            body="Offerra spots job posts on LinkedIn, Indeed and 50+ ATS platforms."
        >
            <Lock className="h-3 w-3 shrink-0 text-[#5B5C63]" />
            <span className="min-w-0 flex-1 truncate text-xs text-[#5B5C63]">linkedin.com/jobs/view/backend…</span>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#E7F6EC] px-2 py-0.5 text-xs font-medium text-[#15803D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" /> Job detected
            </span>
        </StepCard>,
        <StepCard
            key="2"
            active={active === 1}
            lit={reached >= 1}
            label="02 · Tailor"
            title="Save and tailor"
            body="One click saves the role. AI reworks your CV and drafts the letter."
        >
            <span className="shrink-0 text-xs font-medium text-[#5B5C63]">CV match</span>
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-[#E3E3EA]">
                <span
                    className={cn(
                        "block h-full rounded-full transition-[width,background-color] duration-500 ease-in-out",
                        reached >= 1 ? "w-[63%] bg-brand" : "w-[42%] bg-[#8A8B95]"
                    )}
                />
            </span>
            <span
                className={cn(
                    "w-8 shrink-0 text-right font-mono text-[13px] font-semibold tabular-nums transition-colors duration-500",
                    reached >= 1 ? "text-brand" : "text-[#5B5C63]"
                )}
            >
                {reached >= 1 ? "94%" : "62%"}
            </span>
        </StepCard>,
        <StepCard
            key="3"
            active={active === 2}
            lit={reached >= 2}
            label="03 · Land"
            title="Prepare and land it"
            body="Practise the likely questions, then track the offer through to signing."
        >
            {reached >= 2 ? (
                <span key="offer" className="flex min-w-0 flex-1 animate-[fade-in_0.5s_ease-in-out] items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#0B0B0D]" strokeWidth={2.5} />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#0B0B0D]">Shopify · Software Engineer</span>
                    <span className="shrink-0 rounded-full bg-[#E7F6EC] px-2 py-0.5 text-xs font-medium text-[#15803D]">Offer received</span>
                </span>
            ) : (
                <span key="interview" className="flex min-w-0 flex-1 animate-[fade-in_0.45s_ease-out] items-center gap-2">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#5B5C63]" />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#5B5C63]">Paystack · Tue, 10:00</span>
                    <span className="shrink-0 rounded-full bg-[#FEF3E2] px-2 py-0.5 text-xs font-medium text-[#B45309]">Interview</span>
                </span>
            )}
        </StepCard>,
    ];

    return (
        <section id="how-it-works" className="scroll-mt-20 bg-white px-4 py-20 sm:px-6 lg:py-[120px]">
            <div data-reveal-group className="mx-auto flex max-w-[600px] flex-col items-center gap-5 text-center">
                <SectionChip>How it works</SectionChip>
                <SectionTitle>
                    Three steps.
                    <br />
                    Zero spreadsheets.
                </SectionTitle>
            </div>

            <div ref={ref}>
                {/* Small screens: a simple list, highlighting each step in turn */}
                <ol data-reveal-group className="mx-auto mt-12 max-w-[420px] space-y-4 lg:hidden">
                    {steps.map((s, i) => (
                        <li key={i}>{s}</li>
                    ))}
                </ol>

                {/* Large screens: cards either side of the route */}
                <div data-reveal className="mx-auto mt-6 hidden max-w-[988px] grid-cols-[388px_212px_388px] grid-rows-[repeat(3,minmax(0,1fr))] gap-y-2.5 lg:grid">
                    <div className="col-start-1 row-start-1">{steps[0]}</div>
                    <div className="col-start-3 row-start-2">{steps[1]}</div>
                    <div className="col-start-1 row-start-3">{steps[2]}</div>

                    <div className="relative col-start-2 row-span-3 row-start-1" aria-hidden>
                        <svg viewBox="0 0 212 600" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
                            {/* Into step 1 */}
                            <path d="M65 0 L65 98" stroke={blue} strokeWidth="2" vectorEffect="non-scaling-stroke" />
                            {/* The whole route, dotted */}
                            <path
                                d="M65 102 C65 210, 145 200, 145 302 C145 400, 65 400, 65 502 L65 600"
                                fill="none"
                                stroke={pale}
                                strokeWidth="2"
                                strokeDasharray="2 6"
                                strokeLinecap="round"
                                vectorEffect="non-scaling-stroke"
                            />
                            {/* The part travelled so far, solid */}
                            <motion.path
                                d="M65 102 C65 210, 145 200, 145 302"
                                fill="none"
                                stroke={blue}
                                strokeWidth="2"
                                vectorEffect="non-scaling-stroke"
                                initial={false}
                                animate={{ pathLength: legA, opacity: legA ? 1 : 0 }}
                                transition={{ duration: 0.5, ease: EASE }}
                            />
                            <motion.path
                                d="M145 302 C145 400, 65 400, 65 502"
                                fill="none"
                                stroke={blue}
                                strokeWidth="2"
                                vectorEffect="non-scaling-stroke"
                                initial={false}
                                animate={{ pathLength: legB, opacity: legB ? 1 : 0 }}
                                transition={{ duration: 0.5, ease: EASE }}
                            />
                            {/* Connectors from each node to its card */}
                            {[
                                ["M0 102 L40 102", 0],
                                ["M172 302 L212 302", 1],
                                ["M0 502 L40 502", 2],
                            ].map(([d, i]) => (
                                <path
                                    key={d}
                                    d={d as string}
                                    strokeWidth="1.5"
                                    vectorEffect="non-scaling-stroke"
                                    className="transition-[stroke] duration-500"
                                    style={{ stroke: reached >= (i as number) ? blue : pale }}
                                />
                            ))}
                        </svg>

                        {/* The head of the line while it travels between two steps */}
                        <span
                            className={cn(
                                "absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand transition-opacity duration-500",
                                step === 1 || step === 3 ? "opacity-100" : "opacity-0"
                            )}
                            style={{ left: "49.5%", top: step >= 3 ? "66.75%" : "34.04%" }}
                        />

                        <Node left="65px" top="16.67%" filled halo={active === 0}>
                            <Download className="h-5 w-5" />
                        </Node>
                        <Node left="145px" top="50%" filled={reached >= 1} halo={active === 1}>
                            <Sparkles className="h-5 w-5" />
                        </Node>
                        <Node left="65px" top="83.33%" filled={reached >= 2} halo={active === 2}>
                            <Check className="h-5 w-5" />
                        </Node>
                    </div>
                </div>
            </div>
        </section>
    );
}
