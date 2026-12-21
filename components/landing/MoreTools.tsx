"use client";

import { useRef } from "react";
import type { ReactNode } from "react";
import { Mail, Sparkles } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { useStepLoop } from "./shared";

/*
 * Figma prototypes for these tiles:
 * - "Bento / Gmail flow": invite arrives (1s) → Offerra's note appears (0.9s) → the job moves to
 *   Interview and holds (2.4s) → dissolve back. 0.4s smart-animate between steps.
 * - "Bento / Readiness bars" and "Bento / Analytics bars": grow after 0.4s (0.9s ease-out),
 *   hold 3s, shrink back (0.6s ease-in).
 */
const GMAIL_STEPS = [1350, 1300, 2800];
const BAR_STEPS = [1000, 3900];
const ANALYTICS = [18, 30, 24, 40, 34, 48, 60];

function ToolCard({ className, children }: { className?: string; children: ReactNode }) {
    return <div className={cn("overflow-hidden rounded-3xl border border-[#E7E7EF] bg-white", className)}>{children}</div>;
}

function ToolCopy({ title, chip, children }: { title: string; chip?: ReactNode; children: ReactNode }) {
    return (
        <div className="space-y-2">
            <h3 className="flex flex-wrap items-center gap-2 text-xl font-medium leading-[26px] tracking-[-0.015em] text-[#0B0B0D]">
                {title}
                {chip}
            </h3>
            <p className="text-[15px] leading-[23px] text-[#55565D]">{children}</p>
        </div>
    );
}

function MiniChip({ tone, children }: { tone: "blue" | "green" | "amber"; children: ReactNode }) {
    const tones = {
        blue: "bg-[#EEF1FE] text-[#1B3FC7]",
        green: "bg-[#E7F6EC] text-[#15803D]",
        amber: "bg-[#FEF3E2] text-[#B45309]",
    };
    return (
        <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium leading-4", tones[tone])}>
            {children}
        </span>
    );
}

const Dot = ({ className }: { className: string }) => <span className={cn("h-1.5 w-1.5 rounded-full", className)} />;

function Signature({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 132 30" fill="none" className={className} aria-hidden>
            <path
                d="M2 26c6-10 10-18 14-18s1 16 5 16 7-18 12-18 2 16 7 16 6-14 11-14 3 12 8 12 9-10 16-12 14-2 20 0 14 6 22 4 12-8 13-10"
                stroke="#0B0B0D"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function GmailFlow() {
    const ref = useRef<HTMLDivElement>(null);
    // With reduced motion, show the finished move.
    const step = useStepLoop(ref, GMAIL_STEPS, 2);
    const moved = step === 2;

    return (
        <div ref={ref} aria-hidden className="rounded-2xl bg-[#F4F5FA] p-5">
            <div className="flex items-center gap-3 rounded-xl border border-[#E6E6EC] bg-white p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#FDECE4] text-[#C2410C]">
                    <Mail className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold leading-[18px] text-[#0B0B0D]">Paystack Recruiting</div>
                    <div className="truncate text-xs leading-4 text-[#55565D]">Interview invitation — Senior Backend Engineer</div>
                </div>
                <span className="text-xs text-[#8A8B95]">9:41</span>
            </div>
            <div className={cn("relative flex justify-center py-2.5 transition-opacity duration-[400ms] ease-in-out", step === 0 ? "opacity-0" : "opacity-100")}>
                <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-[#C8D3FA]" />
                <span className="relative inline-flex items-center gap-1.5 rounded-full border border-[#C8D3FA] bg-white px-2.5 py-1 text-xs font-medium text-[#1B3FC7]">
                    <Sparkles className="h-3 w-3" /> Offerra moved it to Interview
                </span>
            </div>
            <div
                className={cn(
                    "flex items-center gap-3 rounded-xl border bg-white p-3 transition-colors duration-[400ms] ease-in-out",
                    moved ? "border-[#F3C98B]" : "border-[#E6E6EC]"
                )}
            >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#E7F6EC] text-[13px] font-semibold text-[#15803D]">
                    P
                </span>
                <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold leading-[18px] text-[#0B0B0D]">Senior Backend Engineer</div>
                    <div className="truncate text-xs leading-4 text-[#55565D]">Paystack · Lagos</div>
                </div>
                {moved ? (
                    <span key="interview" className="animate-[fade-in_0.4s_ease-in-out]">
                        <MiniChip tone="amber">
                            <Dot className="bg-[#B45309]" /> Interview
                        </MiniChip>
                    </span>
                ) : (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F3F3F8] px-2.5 py-1 text-xs font-medium leading-4 text-[#0B0B0D]">
                        <Dot className="bg-[#0B0B0D]" /> Applied
                    </span>
                )}
            </div>
        </div>
    );
}

function ScoreTiles() {
    const ref = useRef<HTMLDivElement>(null);
    // Step 0: bars at rest, step 1: grown. With reduced motion, show them grown.
    const grown = useStepLoop(ref, BAR_STEPS, 1) === 1;
    const motion = grown ? "duration-[900ms] ease-out" : "duration-[600ms] ease-in";
    const circumference = 2 * Math.PI * 33;

    return (
        <div ref={ref} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* CV match */}
            <ToolCard className="space-y-6 p-7">
                <ToolCopy title="CV match score">See how well your CV fits each role before you apply.</ToolCopy>
                <div className="flex items-center gap-5">
                    <div className="relative h-[76px] w-[76px] shrink-0">
                        <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90" aria-hidden>
                            <circle cx="38" cy="38" r="33" fill="none" stroke="#EEF1FE" strokeWidth="6" />
                            <circle
                                cx="38"
                                cy="38"
                                r="33"
                                fill="none"
                                stroke="#2350F0"
                                strokeWidth="6"
                                strokeLinecap="round"
                                strokeDasharray={`${circumference} ${circumference}`}
                                className={cn("transition-[stroke-dashoffset]", motion)}
                                style={{ strokeDashoffset: circumference * (grown ? 0.22 : 0.97) }}
                            />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-[21px] font-semibold text-[#0B0B0D]">78%</span>
                    </div>
                    <div className="min-w-0 flex-1 space-y-2.5">
                        {[
                            ["Paystack", 82],
                            ["Flutterwave", 74],
                            ["Andela", 70],
                        ].map(([name, v]) => (
                            <div key={name} className="space-y-1.5">
                                <div className="flex justify-between text-xs text-[#55565D]">
                                    <span>{name}</span>
                                    <span className="font-mono font-medium text-[#0B0B0D]">{v}%</span>
                                </div>
                                <div className="h-1 rounded-full bg-[#EEF1FE]">
                                    <div className={cn("h-full rounded-full bg-brand transition-[width]", motion)} style={{ width: grown ? `${v}%` : "4px" }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </ToolCard>

            {/* Analytics */}
            <ToolCard className="space-y-6 p-7">
                <ToolCopy title="Search analytics">See your response rate and how it’s moving, month to month.</ToolCopy>
                <div className="space-y-4">
                    <div className="flex items-center gap-2.5">
                        <span className="text-[26px] font-medium leading-8 tracking-[-0.02em] text-[#0B0B0D]">34%</span>
                        <span className="text-[13px] text-[#55565D]">response rate</span>
                        <MiniChip tone="green">+8%</MiniChip>
                    </div>
                    <div className="flex h-[60px] items-end gap-2" aria-hidden>
                        {ANALYTICS.map((h, i) => (
                            <div
                                key={i}
                                className={cn(
                                    "flex-1 rounded-[4px] transition-[height]",
                                    motion,
                                    i === ANALYTICS.length - 1 ? "bg-brand" : "bg-[#DCE3FD]"
                                )}
                                style={{ height: grown ? h : 6 }}
                            />
                        ))}
                    </div>
                </div>
            </ToolCard>
        </div>
    );
}

export function MoreTools() {
    return (
        <section className="bg-[#F7F7FA] px-4 py-16 sm:px-6 lg:pb-[120px] lg:pt-16">
            <div className="mx-auto max-w-[1200px]">
                <div data-reveal-group className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <h2 className="text-[34px] font-medium leading-[40px] tracking-[-0.03em] text-[#0B0B0D] lg:text-[44px] lg:leading-[50px]">
                        And the details that
                        <br />
                        save you hours.
                    </h2>
                    <p className="max-w-[300px] text-[17px] leading-[27px] text-[#55565D] sm:text-right">
                        Small tools that remove the busywork between applying and signing.
                    </p>
                </div>

                <div data-reveal-group className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-[480px_minmax(0,1fr)]">
                    {/* DocSign */}
                    <ToolCard className="flex flex-col lg:row-span-2">
                        <div className="p-7 pb-6">
                            <ToolCopy title="DocSign Pro">
                                Fill offer letters and NDAs with AI, then sign them without leaving Offerra.
                            </ToolCopy>
                        </div>
                        <div className="flex flex-1 items-center justify-center rounded-t-3xl bg-[#F3F3F8] px-6 py-12 lg:px-[70px]">
                            <div className="w-full max-w-[340px] space-y-3 rounded-2xl border border-[#E7E7EF] bg-white p-6">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <div className="text-[15px] font-semibold leading-5 text-[#0B0B0D]">Offer of employment</div>
                                        <div className="text-xs leading-4 text-[#55565D]">Shopify · Page 1 of 3</div>
                                    </div>
                                    <MiniChip tone="blue">
                                        <Sparkles className="h-3 w-3" /> AI filled 6
                                    </MiniChip>
                                </div>
                                {[
                                    ["Full name", "Pelumi Isola"],
                                    ["Role", "Software Engineer"],
                                    ["Start date", "11 January 2027"],
                                ].map(([label, value]) => (
                                    <div key={label} className="flex items-center justify-between rounded-md bg-[#EEF1FE] px-3 py-2.5">
                                        <span className="text-xs text-[#1B3FC7]">{label}</span>
                                        <span className="text-[13px] font-medium text-[#0B0B0D]">{value}</span>
                                    </div>
                                ))}
                                <div className="rounded-lg border border-dashed border-[#C9D3FB] px-3.5 pb-3 pt-3.5">
                                    <Signature className="h-[30px] w-[132px]" />
                                    <div className="mt-2 flex items-center justify-between">
                                        <span className="text-xs text-[#55565D]">Signed by Pelumi Isola</span>
                                        <MiniChip tone="green">
                                            <Dot className="bg-[#15803D]" /> Signed
                                        </MiniChip>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </ToolCard>

                    {/* Gmail sync */}
                    <ToolCard className="grid grid-cols-1 gap-6 p-7 md:grid-cols-[minmax(0,1fr)_378px] md:pr-6">
                        <ToolCopy title="Gmail sync" chip={<MiniChip tone="amber">Coming soon</MiniChip>}>
                            Recruiter replies and interview invites move each job to the right stage — automatically.
                        </ToolCopy>
                        <GmailFlow />
                    </ToolCard>

                    <ScoreTiles />
                </div>
            </div>
        </section>
    );
}
