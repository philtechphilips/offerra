"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Briefcase, Sparkles, Upload, Mail, CheckCircle2, Zap, Edit, Brain,
    Shield, Play, Pause, Target, Award,
} from "lucide-react";
import { cn } from "@/app/lib/utils";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { PillLink, SectionChip, SectionTitle, StartButton } from "@/components/landing/shared";
import { Chip, CompanyMark, StageChip } from "@/components/dashboard/ui";

/* ─────────────────────────────────────────────
   CONSTANTS & DATA
───────────────────────────────────────────── */
const features = [
    {
        id: "track",
        icon: Briefcase,
        label: "Smart tracking",
        color: "text-brand",
        bg: "bg-brand-50",
        headline: "Every application. One place.",
        body: "Save jobs in one click with the Chrome extension, or add them by hand. Drag each one from Applied to Interview to Offer as things move.",
        stat: { value: "50+", label: "job boards supported" },
        visual: <TrackVisual />,
    },
    {
        id: "ai-match",
        icon: Target,
        label: "CV–job matching",
        color: "text-ok",
        bg: "bg-ok-bg",
        headline: "Know your odds before you apply.",
        body: "Offerra scores each job against your active resume — surfacing strengths, skills gaps, and quick-win tips in seconds.",
        stat: { value: "0–100", label: "match score for every job" },
        visual: <MatchVisual />,
    },
    {
        id: "optimizer",
        icon: Edit,
        label: "Resume optimizer",
        color: "text-violet",
        bg: "bg-violet-bg",
        headline: "Tailor your CV in one click.",
        body: "Paste a job description. Offerra rewrites your bullet points, surfaces the right keywords, and exports a polished PDF or Word doc.",
        stat: { value: "PDF + Word", label: "export formats" },
        visual: <OptimizerVisual />,
    },
    {
        id: "prep",
        icon: Brain,
        label: "Interview prep",
        color: "text-warn",
        bg: "bg-warn-bg",
        headline: "Walk into every interview ready.",
        body: "AI generates role-specific STAR questions with model answers — explained so you understand the why, not just the words.",
        stat: { value: "16–20", label: "questions per prep guide" },
        visual: <PrepVisual />,
    },
    {
        id: "bios",
        icon: Sparkles,
        label: "Social bios",
        color: "text-brand-navy",
        bg: "bg-brand-100",
        headline: "LinkedIn. GitHub. Upwork. Done.",
        body: "One click turns your CV into polished bios across all four platforms — with the right tone for each audience.",
        stat: { value: "4", label: "platforms in one go" },
        visual: <BiosVisual />,
    },
    {
        id: "gmail",
        icon: Mail,
        label: "Gmail sync",
        color: "text-danger",
        bg: "bg-danger-bg",
        headline: "Your inbox becomes your tracker.",
        body: "Coming soon. Connect Gmail and Offerra will spot application confirmations, interview invites and technical tests, and update your board for you.",
        stat: { value: "Soon", label: "in development" },
        visual: <GmailVisual />,
    },
];

const steps = [
    { n: "01", icon: Upload, label: "Upload your CV", desc: "PDF, Word, or plain text — parsed by AI in seconds." },
    { n: "02", icon: Briefcase, label: "Add applications", desc: "Save them from job boards with the extension, or add them by hand." },
    { n: "03", icon: Zap, label: "Let AI work", desc: "Matching, optimization, prep guides — on demand." },
    { n: "04", icon: Award, label: "Land the offer", desc: "Track offers, compare roles, celebrate wins." },
];

const stats = [
    { val: "6", label: "AI tools in one dashboard" },
    { val: "50+", label: "Job boards supported" },
    { val: "16–20", label: "Questions per prep guide" },
    { val: "3", label: "Public profile themes" },
];

const focusRing = "outline-none focus-visible:ring-4 focus-visible:ring-brand/15";
const eyebrow = "font-mono text-[11px] font-medium uppercase leading-4 tracking-[0.06em]";

/* ─────────────────────────────────────────────
   MINI VISUAL COMPONENTS (fake UI previews)
───────────────────────────────────────────── */
function TrackVisual() {
    const apps = [
        { title: "Senior Frontend Engineer", co: "Stripe", status: "interview", match: 94 },
        { title: "Product Designer", co: "Notion", status: "applied", match: 78 },
        { title: "Full-Stack Developer", co: "Linear", status: "offer", match: 91 },
    ];
    return (
        <div className="space-y-2.5">
            {apps.map((a, i) => (
                <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.12 }}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3.5"
                >
                    <div className="flex min-w-0 items-center gap-3">
                        <CompanyMark name={a.co} size={34} />
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium leading-5 text-ink">{a.title}</p>
                            <p className="text-xs leading-4 text-ink-3">{a.co}</p>
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                        <span className="font-mono text-[13px] font-medium text-brand">{a.match}%</span>
                        <StageChip status={a.status} />
                    </div>
                </motion.div>
            ))}
        </div>
    );
}

function MatchVisual() {
    const [score] = useState(87);
    const c = 2 * Math.PI * 50;
    return (
        <div className="flex flex-col items-center gap-6 rounded-2xl border border-line bg-white p-6">
            <div className="relative h-32 w-32">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                    <circle cx="60" cy="60" r="50" fill="none" strokeWidth="10" className="stroke-soft" />
                    <motion.circle
                        cx="60" cy="60" r="50"
                        fill="none"
                        strokeWidth="10"
                        strokeLinecap="round"
                        className="stroke-brand"
                        strokeDasharray={`${c}`}
                        initial={{ strokeDashoffset: c }}
                        animate={{ strokeDashoffset: c * (1 - score / 100) }}
                        transition={{ duration: 1.2, ease: "easeOut" }}
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[28px] font-medium leading-8 tracking-[-0.03em] text-ink">{score}%</span>
                    <span className="text-xs leading-4 text-ink-3">Match</span>
                </div>
            </div>
            <div className="w-full space-y-3">
                {([["ATS keywords", 95], ["Skills alignment", 82], ["Experience level", 88]] as const).map(([label, val]) => (
                    <div key={label} className="space-y-1.5">
                        <div className="flex justify-between text-[13px] leading-[18px]">
                            <span className="text-ink-2">{label}</span>
                            <span className="font-mono text-ink-3">{val}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-[3px] bg-soft">
                            <motion.div
                                className="h-full rounded-[3px] bg-brand"
                                initial={{ width: 0 }}
                                animate={{ width: `${val}%` }}
                                transition={{ duration: 1, ease: "easeOut" }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function OptimizerVisual() {
    const [phase, setPhase] = useState(0);
    useEffect(() => {
        const t = setTimeout(() => setPhase(1), 900);
        return () => clearTimeout(t);
    }, []);
    return (
        <div className="space-y-2.5">
            <div className="rounded-xl border border-line bg-white p-4">
                <p className={cn(eyebrow, "mb-2 text-ink-4")}>Before</p>
                <p className="text-[13px] leading-5 text-ink-3 line-through">Worked on front-end tasks and helped the team with various projects.</p>
            </div>
            {phase === 1 && (
                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-brand-200 bg-brand-50 p-4"
                >
                    <p className={cn(eyebrow, "mb-2 text-brand")}>After — AI optimized</p>
                    <p className="text-[13px] font-medium leading-5 text-ink-2">Architected 12 React components reducing bundle size by 34%, accelerating team delivery velocity by 2× across 3 product squads.</p>
                </motion.div>
            )}
        </div>
    );
}

function PrepVisual() {
    const qs = [
        "Describe a time you led a cross-functional project under a tight deadline.",
        "How do you approach debugging a production issue with incomplete logs?",
    ];
    return (
        <div className="space-y-2.5">
            {qs.map((q, i) => (
                <motion.div
                    key={i}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.2 }}
                    className="rounded-xl border border-line bg-white p-4"
                >
                    <div className="flex items-start gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-warn-bg text-warn">
                            <Brain className="h-3.5 w-3.5" />
                        </span>
                        <p className="pt-0.5 text-[13px] font-medium leading-5 text-ink">{q}</p>
                    </div>
                    <div className="mt-3 rounded-lg bg-soft px-3.5 py-3">
                        <p className={cn(eyebrow, "mb-1 text-warn")}>Suggested answer</p>
                        <p className="text-[13px] leading-5 text-ink-2">Start with context, then action, result…</p>
                    </div>
                </motion.div>
            ))}
        </div>
    );
}

function BiosVisual() {
    const platforms = [
        { label: "LinkedIn", color: "text-brand" },
        { label: "GitHub", color: "text-ink" },
        { label: "X / Twitter", color: "text-ink" },
        { label: "Upwork", color: "text-ok" },
    ];
    return (
        <div className="grid grid-cols-2 gap-2.5">
            {platforms.map((p, i) => (
                <motion.div
                    key={p.label}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4"
                >
                    <span className={cn("text-[13px] font-semibold leading-[18px]", p.color)}>{p.label}</span>
                    <div className="space-y-1.5" aria-hidden>
                        <div className="h-1.5 w-full rounded-full bg-soft" />
                        <div className="h-1.5 w-3/4 rounded-full bg-soft" />
                        <div className="h-1.5 w-5/6 rounded-full bg-soft" />
                    </div>
                    <span className="flex items-center gap-1.5 text-xs leading-4 text-ink-3">
                        <CheckCircle2 className="h-3.5 w-3.5 text-ok" />
                        Generated
                    </span>
                </motion.div>
            ))}
        </div>
    );
}

function GmailVisual() {
    const emails = [
        { from: "careers@stripe.com", subject: "Your application was received", tag: "Applied", tone: "blue" as const },
        { from: "recruiting@linear.app", subject: "Interview invite — Technical Round", tag: "Interview", tone: "violet" as const },
        { from: "hr@notion.so", subject: "Technical assessment enclosed", tag: "Test", tone: "amber" as const },
    ];
    return (
        <div className="space-y-2.5">
            {emails.map((e, i) => (
                <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.15 }}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white p-4"
                >
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-danger-bg text-danger">
                            <Mail className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                            <p className="truncate font-mono text-[11px] leading-4 text-ink-4">{e.from}</p>
                            <p className="mt-0.5 truncate text-[13px] font-medium leading-[18px] text-ink">{e.subject}</p>
                        </div>
                    </div>
                    <Chip tone={e.tone} dot>{e.tag}</Chip>
                </motion.div>
            ))}
        </div>
    );
}

/* ─────────────────────────────────────────────
   PAGE
───────────────────────────────────────────── */
export default function DemoPage() {
    const [active, setActive] = useState(0);
    const [paused, setPaused] = useState(false);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const resetInterval = () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        if (!paused) {
            intervalRef.current = setInterval(() => {
                setActive((p) => (p + 1) % features.length);
            }, 4500);
        }
    };

    useEffect(() => {
        resetInterval();
        return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [paused, active]);

    const feat = features[active];
    const Icon = feat.icon;

    return (
        <div className="min-h-screen bg-white selection:bg-brand-100">
            <Navbar />

            <main>
                {/* ── HERO ── */}
                <section className="relative overflow-hidden bg-[#F7F7FA] px-4 pb-20 pt-32 sm:px-6 sm:pt-[160px] lg:pb-[120px]">
                    {/* Faint grid behind the headline */}
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 top-0 h-[760px] bg-[linear-gradient(to_right,#EBEBF1_1px,transparent_1px),linear-gradient(to_bottom,#EBEBF1_1px,transparent_1px)] bg-[size:64px_64px] bg-[position:center_top] [mask-image:radial-gradient(ellipse_55%_60%_at_50%_42%,#000_35%,transparent_85%)]"
                    />

                    <motion.div
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="relative mx-auto flex max-w-[640px] flex-col items-center gap-6 text-center"
                    >
                        <SectionChip className="gap-2">
                            <Sparkles className="h-3.5 w-3.5" /> AI-powered career platform
                        </SectionChip>

                        <h1 className="text-[44px] font-medium leading-[48px] tracking-[-0.035em] text-black sm:text-[60px] sm:leading-[64px] lg:text-[72px] lg:leading-[76px]">
                            Meet <span className="text-brand">Offerra</span>
                        </h1>
                        <p className="max-w-[560px] text-[17px] leading-[27px] text-ink-3 sm:text-lg sm:leading-7">
                            The silent career assistant that tracks every application, sharpens your resume, preps your interviews, and writes your social bios — all powered by AI.
                        </p>

                        <div className="flex flex-col items-center gap-3 sm:flex-row">
                            <StartButton />
                            <PillLink href="#features" tone="outline">
                                See how it works
                            </PillLink>
                        </div>

                        {/* Social proof strip */}
                        <ul className="mt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm leading-5 text-ink-3">
                            {[
                                { icon: Briefcase, text: "Works on 50+ job boards" },
                                { icon: Shield, text: "Your data is never sold" },
                                { icon: Zap, text: "Powered by OpenAI" },
                            ].map(({ icon: I, text }) => (
                                <li key={text} className="flex items-center gap-2">
                                    <I className="h-4 w-4 text-brand" /> {text}
                                </li>
                            ))}
                        </ul>
                    </motion.div>
                </section>

                {/* ── HOW IT WORKS ── */}
                <section className="bg-white px-4 py-20 sm:px-6 lg:py-[120px]">
                    <div className="mx-auto max-w-[1200px]">
                        <div data-reveal-group className="mx-auto flex max-w-[640px] flex-col items-center gap-5 text-center">
                            <SectionChip>How it works</SectionChip>
                            <SectionTitle>
                                From upload to offer
                                <br className="hidden sm:block" /> in four steps
                            </SectionTitle>
                        </div>
                        <ol className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
                            {steps.map((s, i) => {
                                const SI = s.icon;
                                return (
                                    <motion.li
                                        key={s.n}
                                        initial={{ opacity: 0, y: 20 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: i * 0.1 }}
                                        className={cn(
                                            "rounded-[20px] bg-white p-[22px]",
                                            i === 0 ? "border-[1.5px] border-brand" : "border border-line"
                                        )}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className={cn("font-mono text-xs font-medium leading-4 tracking-[0.04em]", i === 0 ? "text-brand" : "text-ink-4")}>
                                                {s.n}
                                            </span>
                                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand">
                                                <SI className="h-[18px] w-[18px]" />
                                            </span>
                                        </div>
                                        <h3 className="mt-6 text-xl font-medium leading-[26px] tracking-[-0.015em] text-black">{s.label}</h3>
                                        <p className="mt-2 text-[15px] leading-[23px] text-ink-3">{s.desc}</p>
                                    </motion.li>
                                );
                            })}
                        </ol>
                    </div>
                </section>

                {/* ── FEATURE SHOWCASE ── */}
                <section id="features" className="scroll-mt-20 bg-canvas px-4 py-20 sm:px-6 lg:py-[120px]">
                    <div className="mx-auto max-w-[1200px]">
                        <div data-reveal-group className="mx-auto flex max-w-[640px] flex-col items-center gap-5 text-center">
                            <SectionChip>Everything you need</SectionChip>
                            <SectionTitle>
                                Six powerful tools.
                                <br className="hidden sm:block" /> One platform.
                            </SectionTitle>
                            <p className="max-w-[560px] text-[17px] leading-[27px] text-ink-3">
                                Every feature works together — your CV feeds your match scores, match scores guide your prep, prep drives your confidence.
                            </p>
                        </div>

                        {/* Tab strip */}
                        <div data-reveal className="mt-12 flex flex-wrap justify-center gap-2">
                            {features.map((f, i) => {
                                const FI = f.icon;
                                return (
                                    <button
                                        key={f.id}
                                        type="button"
                                        aria-pressed={active === i}
                                        onClick={() => { setActive(i); setPaused(true); }}
                                        className={cn(
                                            "flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors",
                                            focusRing,
                                            active === i
                                                ? "bg-brand text-white"
                                                : "border border-line bg-white text-ink-2 hover:border-line-strong hover:text-ink"
                                        )}
                                    >
                                        <FI className="h-4 w-4" />
                                        {f.label}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Feature panel */}
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={feat.id}
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -16 }}
                                transition={{ duration: 0.3 }}
                                aria-live={paused ? "polite" : "off"}
                                className="mt-8 grid grid-cols-1 items-center gap-10 rounded-[28px] border border-line bg-white p-6 sm:p-10 lg:grid-cols-2 lg:gap-14 lg:p-14"
                            >
                                {/* Left: text */}
                                <div>
                                    <span className={cn("flex h-12 w-12 items-center justify-center rounded-xl", feat.bg)}>
                                        <Icon className={cn("h-5 w-5", feat.color)} />
                                    </span>
                                    <p className={cn(eyebrow, "mt-6 text-xs", feat.color)}>{feat.label}</p>
                                    <h3 className="mt-2 text-[30px] font-medium leading-[36px] tracking-[-0.03em] text-black sm:text-[36px] sm:leading-[42px]">
                                        {feat.headline}
                                    </h3>
                                    <p className="mt-4 text-[17px] leading-[27px] text-ink-3">{feat.body}</p>
                                    <div className="mt-8 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-line pt-6">
                                        <span className={cn("text-[40px] font-medium leading-[44px] tracking-[-0.04em]", feat.color)}>{feat.stat.value}</span>
                                        <span className="text-sm leading-5 text-ink-3">{feat.stat.label}</span>
                                    </div>
                                </div>

                                {/* Right: visual */}
                                <div className="rounded-[20px] bg-soft p-4 sm:p-8">{feat.visual}</div>
                            </motion.div>
                        </AnimatePresence>

                        {/* Progress dots */}
                        <div className="mt-8 flex items-center justify-center gap-1">
                            {features.map((f, i) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    aria-label={`Show ${f.label}`}
                                    aria-pressed={active === i}
                                    onClick={() => { setActive(i); setPaused(true); }}
                                    className={cn("group rounded-full p-1.5", focusRing)}
                                >
                                    <span
                                        className={cn(
                                            "block h-2 rounded-full transition-all",
                                            active === i ? "w-7 bg-brand" : "w-2 bg-line-strong group-hover:bg-ink-4"
                                        )}
                                    />
                                </button>
                            ))}
                            <button
                                type="button"
                                aria-label={paused ? "Play the tour" : "Pause the tour"}
                                onClick={() => setPaused((p) => !p)}
                                className={cn(
                                    "ml-3 flex h-8 w-8 items-center justify-center rounded-full border border-line-strong bg-white text-ink-3 transition-colors hover:bg-soft hover:text-ink",
                                    focusRing
                                )}
                            >
                                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                            </button>
                        </div>
                    </div>
                </section>

                {/* ── STATS STRIP ── */}
                <section className="bg-white px-4 pt-20 sm:px-6 lg:pt-[120px]">
                    <dl data-reveal-group className="mx-auto grid max-w-[1200px] grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-line bg-line lg:grid-cols-4">
                        {stats.map(({ val, label }) => (
                            <div key={label} className="flex flex-col-reverse gap-2 bg-white px-5 py-8 sm:px-8 sm:py-10">
                                <dt className="text-sm leading-5 text-ink-3 sm:text-[15px]">{label}</dt>
                                <dd className="text-[36px] font-medium leading-[40px] tracking-[-0.04em] text-black sm:text-[48px] sm:leading-[52px]">{val}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                {/* ── CTA ── */}
                <section className="bg-white px-4 py-20 sm:px-6 lg:py-[120px]">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="relative mx-auto max-w-[1200px] overflow-hidden rounded-[28px] bg-brand px-7 py-14 sm:px-[72px] sm:py-[76px]"
                    >
                        {/* Concentric rings */}
                        <div aria-hidden className="pointer-events-none absolute -right-[130px] top-1/2 hidden -translate-y-1/2 sm:block">
                            <div className="relative h-[620px] w-[620px]">
                                <span className="absolute inset-0 rounded-full border border-white/15" />
                                <span className="absolute inset-[100px] rounded-full border border-white/15" />
                                <span className="absolute inset-[200px] rounded-full border border-white/15" />
                            </div>
                        </div>

                        <div className="relative max-w-[520px]">
                            <h2 className="text-[40px] font-medium leading-[44px] tracking-[-0.035em] text-white sm:text-[60px] sm:leading-[64px]">
                                Your next offer starts here.
                            </h2>
                            <p className="mt-6 text-lg leading-7 text-white/85">
                                Stop juggling spreadsheets and blank cover-letter drafts. Let Offerra handle the busywork so you can focus on showing up great.
                            </p>
                            <div className="mt-9">
                                <StartButton tone="white" />
                            </div>
                            <p className="mt-5 text-sm leading-5 text-white/70">No credit card needed</p>
                        </div>
                    </motion.div>
                </section>
            </main>

            <Footer />
        </div>
    );
}
