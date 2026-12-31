"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRef, useState, type ReactNode } from "react";
import { Check, Minus } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { CompanyTile } from "./bits";
import { SectionTitle, useStepLoop } from "./shared";
import { wrap } from "./wrap";

const ease = [0.22, 1, 0.36, 1] as const;

/** One job followed from the first click to the interview: the four things Offerra does, in order. */
export function OneJob() {
    return (
        <section id="how-it-works" className="scroll-mt-16 bg-soft py-24 lg:py-36">
            <div className={wrap}>
                <div data-reveal>
                    <SectionTitle>
                        Here’s one job,
                        <br />
                        start to finish.
                    </SectionTitle>
                </div>
                <div className="mt-16 space-y-24 lg:mt-24 lg:space-y-36">
                    <Chapter when="Monday morning" title="You find it. Offerra saves it." body="The extension reads the post, checks it against your CV and tells you what’s missing, all before you’ve decided to apply.">
                        <Capture />
                    </Chapter>
                    <Chapter when="A minute later" title="Your CV, rewritten for this post." body="Only the lines that matter change, and only using what’s already true. You see every edit next to the original and approve it.">
                        <Rewrite />
                    </Chapter>
                    <Chapter when="Before lunch" title="A letter that sounds like you." body="Pick how it should sound. It’s built on your own work, and you can change every word.">
                        <Letter />
                    </Chapter>
                    <Chapter when="Thursday" title="One drag to Interview." body="They replied. Move the job across and Offerra lines up the date, the reminder and the practice questions.">
                        <Drag />
                    </Chapter>
                </div>
            </div>
        </section>
    );
}

function Chapter({ when, title, body, children }: { when: string; title: string; body: string; children: ReactNode }) {
    return (
        <article className="grid gap-9 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-20">
            <div data-reveal className="lg:sticky lg:top-32 lg:self-start">
                <p className="text-[17px] font-medium text-brand">{when}</p>
                <h3 className="mt-3 font-display text-[32px] font-medium leading-[37px] tracking-[-0.035em] text-ink lg:text-[38px] lg:leading-[43px]">{title}</h3>
                <p className="mt-4 max-w-[440px] text-[18px] leading-[28px] text-ink-3">{body}</p>
            </div>
            <div data-reveal>{children}</div>
        </article>
    );
}

function Capture() {
    const ref = useRef<HTMLDivElement>(null);
    const step = useStepLoop(ref, [1300, 1500, 1500, 3800], 3);
    const open = step >= 1;
    const read = step >= 2;
    const saved = step === 3;
    const wants = [
        ["Go", true],
        ["PostgreSQL", true],
        ["Payments experience", true],
        ["Kubernetes", false],
    ] as const;
    return (
        <div ref={ref} aria-hidden className="relative overflow-hidden rounded-[28px] bg-white">
            <div className="flex h-14 items-center gap-2 border-b border-line px-5">
                {[0, 1, 2].map((i) => (
                    <span key={i} className="h-3 w-3 rounded-full bg-line-strong" />
                ))}
                <span className="ml-3 flex h-9 flex-1 items-center rounded-[10px] bg-soft px-4 text-[15px] text-ink-4">linkedin.com/jobs</span>
            </div>
            <div className="min-h-[540px] p-6 max-sm:min-h-[620px] sm:p-9 sm:pr-[340px]">
                <CompanyTile name="Paystack" size={56} />
                <p className="mt-5 font-display text-[28px] font-medium leading-[34px] tracking-[-0.03em] text-ink">Senior Backend Engineer</p>
                <p className="mt-1.5 text-base text-ink-3">Paystack, Lagos, Nigeria (hybrid)</p>
                <div className="mt-7 hidden space-y-3 sm:block">
                    <p className="text-base font-medium text-ink">What you’ll do</p>
                    <p className="text-base leading-[26px] text-ink-3">Build and run the Go services that move money for more than 200,000 merchants, from the first design to on-call.</p>
                    <p className="pt-2 text-base font-medium text-ink">What we’re looking for</p>
                    <p className="text-base leading-[26px] text-ink-3">Strong Go and PostgreSQL. Payments experience. Kubernetes in production.</p>
                </div>
            </div>
            <motion.div animate={{ x: open ? 0 : 40, opacity: open ? 1 : 0 }} transition={{ duration: 0.55, ease }} className="absolute inset-x-4 bottom-4 rounded-[22px] border border-line-strong bg-white p-5 sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-[84px] sm:w-[300px]">
                <p className="wordmark text-[22px] leading-6">
                    Offerra<span className="text-brand">.</span>
                </p>
                <div className="mt-4 flex items-end justify-between">
                    <p className="font-display text-[46px] font-medium leading-none tracking-[-0.045em] text-ink">{read ? "62%" : "0%"}</p>
                    <p className="pb-1 text-[15px] text-ink-3">match with your CV</p>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-soft">
                    <motion.div animate={{ width: read ? "62%" : "0%" }} transition={{ duration: 0.9, ease }} className="h-full rounded-full bg-brand" />
                </div>
                <ul className="mt-5 space-y-2.5">
                    {wants.map(([label, has], i) => (
                        <motion.li key={label} animate={{ opacity: read ? 1 : 0.25 }} transition={{ delay: read ? i * 0.12 : 0 }} className="flex items-center gap-2.5 text-base text-ink">
                            {has ? <Check className="h-[18px] w-[18px] text-ok" strokeWidth={2.6} /> : <Minus className="h-[18px] w-[18px] text-warn" strokeWidth={2.6} />}
                            {label}
                            {!has && <span className="ml-auto text-[15px] text-warn">Not on your CV</span>}
                        </motion.li>
                    ))}
                </ul>
                <motion.div animate={{ backgroundColor: saved ? "#E7F6EC" : "#2350F0", color: saved ? "#15803D" : "#ffffff" }} className="mt-5 flex h-12 items-center justify-center gap-2 rounded-[13px] font-display text-base font-medium">
                    {saved && <Check className="h-[18px] w-[18px]" strokeWidth={2.6} />}
                    {saved ? "On your board" : "Save to my board"}
                </motion.div>
            </motion.div>
        </div>
    );
}

const LINES = [
    { before: "Worked on the payments service and fixed bugs.", after: "Kept the payments service running, tracing and fixing the defects that held up merchant payouts.", why: "They asked for payments. You’ve done it, so say it first." },
    { before: "Moved reconciliation off spreadsheets into a Go worker backed by PostgreSQL.", after: "Replaced spreadsheet reconciliation with a nightly Go worker on PostgreSQL, so finance starts each day with matched records.", why: "Go and PostgreSQL, with the result at the end." },
];

function Rewrite() {
    const ref = useRef<HTMLDivElement>(null);
    const step = useStepLoop(ref, [1500, 2300, 5200], 2);
    const score = [62, 81, 94][step];
    return (
        <div ref={ref} aria-hidden className="rounded-[28px] bg-white p-6 sm:p-10">
            <div className="flex items-center justify-between gap-5 border-b border-line pb-6">
                <div>
                    <p className="font-display text-[26px] font-medium leading-8 tracking-[-0.03em] text-ink">Tolu Adeyemi</p>
                    <p className="text-base text-ink-3">Backend Engineer</p>
                </div>
                <div className="text-right">
                    <p className="font-display text-[46px] font-medium leading-none tracking-[-0.045em] text-brand tabular-nums">
                        <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span key={score} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }} className="inline-block">
                                {score}%
                            </motion.span>
                        </AnimatePresence>
                    </p>
                    <p className="mt-1.5 text-[15px] text-ink-3">{score === 62 ? "match today" : "up from 62%"}</p>
                </div>
            </div>
            <p className="mt-7 text-[17px] font-medium text-ink">Kora Logistics</p>
            <ul className="mt-4 space-y-6">
                {LINES.map((line, i) => {
                    const on = step > i;
                    return (
                        <li key={line.before} className="grid gap-x-8 gap-y-3 xl:grid-cols-[minmax(0,1fr)_190px]">
                            <p className="min-h-[88px] text-[17px] leading-[29px]">
                                <span className={cn("bg-no-repeat transition-[background-size,color] duration-700", on ? "text-ink-4" : "text-ink")} style={{ backgroundImage: "linear-gradient(#68728C,#68728C)", backgroundPosition: "0 56%", backgroundSize: on ? "100% 1.5px" : "0% 1.5px" }}>
                                    {line.before}
                                </span>{" "}
                                <motion.span animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.5, delay: on ? 0.45 : 0 }} className="box-decoration-clone rounded-md bg-brand-100 px-1.5 py-0.5 text-ink">
                                    {line.after}
                                </motion.span>
                            </p>
                            <motion.p animate={{ opacity: on ? 1 : 0, x: on ? 0 : 10 }} transition={{ duration: 0.5, delay: on ? 0.7 : 0 }} className="border-l-2 border-brand-300 pl-4 text-[15px] leading-[23px] text-ink-3">
                                {line.why}
                            </motion.p>
                        </li>
                    );
                })}
            </ul>
            <p className="mt-7 flex items-start gap-3 rounded-[18px] bg-soft px-5 py-4 text-base leading-[25px] text-ink-2">
                <Minus className="mt-1 h-[18px] w-[18px] shrink-0 text-warn" strokeWidth={2.6} />
                Kubernetes isn’t in your work yet, so it stays off your CV. Here’s how to talk about it in the interview instead.
            </p>
        </div>
    );
}

const LETTERS = {
    Professional: ["Dear Paystack team,", "You’re looking for someone to keep money moving for 200,000 merchants. At Kora Logistics I look after the payments service, and I replaced our spreadsheet reconciliation with a Go worker on PostgreSQL. Finance now starts each day with matched records.", "I’d welcome a conversation about how your payments team is growing."],
    Relaxed: ["Hi Paystack team,", "Nobody enjoys matching payments by hand. At Kora I built a small Go worker that does it overnight, so finance walks in to records that already agree. Your post sounds like more of that, for 200,000 merchants.", "I’d love to hear what’s keeping your payments team busy."],
    "To the point": ["Dear Paystack team,", "Six years in backend. I run Kora’s payments service and automated its reconciliation in Go and PostgreSQL. Records match before finance logs in.", "I can do the same for your merchants. Could we talk this week?"],
} as const;

function Letter() {
    const [tone, setTone] = useState<keyof typeof LETTERS>("Professional");
    return (
        <div className="rounded-[28px] bg-white p-6 sm:p-10">
            <div role="tablist" aria-label="Tone of the letter" className="inline-flex gap-0.5 rounded-[15px] bg-soft p-1">
                {(Object.keys(LETTERS) as (keyof typeof LETTERS)[]).map((t) => (
                    <button key={t} role="tab" aria-selected={tone === t} onClick={() => setTone(t)} className={cn("relative rounded-[11px] px-2.5 py-2.5 font-display text-[15px] font-medium sm:px-4 sm:text-base outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/25", tone === t ? "text-white" : "text-ink-3 hover:text-ink")}>
                        {tone === t && <motion.span layoutId="tone" className="absolute inset-0 rounded-[11px] bg-brand" transition={{ duration: 0.35, ease }} />}
                        <span className="relative">{t}</span>
                    </button>
                ))}
            </div>
            <div className="mt-8 min-h-[330px] sm:min-h-[290px]">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div key={tone} role="tabpanel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="max-w-[620px] space-y-5 text-[18px] leading-[31px] text-ink" style={{ fontFamily: "var(--font-cv-serif)" }}>
                        {LETTERS[tone].map((p) => (
                            <p key={p}>{p}</p>
                        ))}
                        <p className="font-signature text-[52px] leading-[1.1] text-brand">Tolu Adeyemi</p>
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
}

function Drag() {
    const ref = useRef<HTMLDivElement>(null);
    const step = useStepLoop(ref, [1500, 700, 1100, 3800], 3);
    const lifted = step === 1 || step === 2;
    const across = step >= 2;
    const card = (company: string, role: string, note: ReactNode) => (
        <div className="rounded-[18px] bg-white p-3.5 sm:p-5">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3.5">
                <CompanyTile name={company} size={42} />
                <div className="min-w-0">
                    <p className="truncate text-[17px] font-medium leading-6 text-ink">{company}</p>
                    <p className="hidden truncate text-[15px] text-ink-3 sm:block">{role}</p>
                </div>
            </div>
            <div className="mt-1.5 truncate text-[15px] text-ink-3 sm:mt-3.5">{note}</div>
        </div>
    );
    return (
        <div ref={ref} aria-hidden className="grid grid-cols-2 items-end gap-3 rounded-[28px] bg-white p-3 sm:gap-5 sm:p-5">
            <div className="h-[400px] rounded-[22px] bg-soft p-3">
                <p className="px-2 pb-3.5 pt-1.5 font-display text-[18px] font-medium text-ink">Applied</p>
                <div className="relative space-y-3">
                    <div
                        className={cn(
                            "relative z-10 rounded-[20px] border-2 transition-[transform,border-color] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                            across ? "duration-[800ms]" : "duration-300",
                            lifted ? "border-brand" : "border-transparent",
                            across ? "translate-x-[calc(100%+36px)] -translate-y-[44px] sm:translate-x-[calc(100%+44px)]" : "",
                            lifted && "rotate-3 scale-[1.03]"
                        )}
                    >
                        {card("Paystack", "Senior Backend Engineer", <span className={cn(across && step === 3 && "font-medium text-brand")}>{step === 3 ? "Tuesday, 10:00" : "No reply yet"}</span>)}
                    </div>
                    <motion.div animate={{ y: across ? -148 : 0 }} transition={{ duration: 0.6, ease, delay: across ? 0.25 : 0 }}>
                        {card("Vercel", "Infrastructure Engineer", "No reply yet")}
                    </motion.div>
                </div>
            </div>
            <div className={cn("h-[444px] rounded-[22px] p-3 transition-colors duration-300", lifted ? "bg-brand-100" : "bg-brand-50")}>
                <p className="px-2 pb-3.5 pt-1.5 font-display text-[18px] font-medium text-ink">Interview</p>
                <div className="h-[136px] rounded-[20px] border-2 border-dashed border-brand-200" />
                <div className="mt-3">{card("Andela", "Backend Engineer", "Monday, 11:00")}</div>
                <motion.p animate={{ opacity: step === 3 ? 1 : 0, y: step === 3 ? 0 : 8 }} transition={{ duration: 0.4, delay: step === 3 ? 0.3 : 0 }} className="mt-3 rounded-[16px] bg-brand px-4 py-3 text-[15px] leading-[22px] text-white">
                    18 practice questions are ready for Paystack
                </motion.p>
            </div>
        </div>
    );
}
