"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Plus, Sparkles } from "lucide-react";
import api from "@/app/lib/api";
import type { TailoringSummary } from "@/app/lib/cv";
import { CHROME_STORE_URL, EXTENSION_FLAG_KEY } from "@/app/lib/constants";
import { daysFromToday, jobPlace, nextStep, parseDay } from "@/app/lib/jobs";
import { cn } from "@/app/lib/utils";
import { useAuthStore } from "@/app/store/authStore";
import { useJobStore, type JobApplication } from "@/app/store/jobStore";
import { useNotificationStore } from "@/app/store/notificationStore";
import { DateTile } from "@/components/dashboard/DateTile";
import { Button, CompanyMark, StageChip, StatStrip } from "@/components/dashboard/ui";

const DAY = 86400000;
const heading = "font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink";
const quietLink = "text-[15px] font-medium text-brand hover:text-brand-deep";

type Todo = { key: string; title: string; note: string; action: string; href: string; late?: boolean };

/** What is worth doing today, most pressing first. */
function todos(jobs: JobApplication[], tailored: Set<string>): Todo[] {
    const list: (Todo & { rank: number })[] = [];
    for (const job of jobs) {
        const href = `/dashboard/applications/${job.id}`;
        const date = parseDay(job.follow_up_date);
        const diff = date ? daysFromToday(date) : null;
        const when = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff !== null && diff < 0 ? `${-diff} ${diff === -1 ? "day" : "days"} late` : "";
        if (job.status === "rejected") continue;
        if (job.status === "interview" && diff !== null && diff >= 0 && diff <= 3) {
            list.push({ key: job.id, rank: diff, title: `Practise for ${job.company}`, note: `${job.follow_up_note || "Interview"}, ${when.toLowerCase() || date!.toLocaleDateString(undefined, { weekday: "long" })}`, action: "Practise", href: `/dashboard/prep?job=${job.id}` });
        } else if (diff !== null && diff <= 1) {
            list.push({ key: job.id, rank: diff < 0 ? 1 : diff, title: job.follow_up_note ? `${job.company}: ${job.follow_up_note}` : `Follow up with ${job.company}`, note: `${job.title}. ${when}`, action: "Open", href, late: diff < 0 });
        } else if (job.status === "offer") {
            list.push({ key: job.id, rank: 2, title: `Read ${job.company}’s offer`, note: "Upload it, check it and sign it in Documents.", action: "Open", href });
        } else if (job.status === "tracking" && !tailored.has(job.id)) {
            list.push({ key: job.id, rank: 5, title: `Tailor your CV for ${job.company}`, note: job.title, action: "Tailor", href: `/dashboard/optimizer?job=${job.id}` });
        }
    }
    return list.sort((a, b) => a.rank - b.rank).slice(0, 4);
}

export default function HomePage() {
    const user = useAuthStore((s) => s.user);
    const { stats, fetchStats } = useJobStore();
    const { notifications } = useNotificationStore();
    const [jobs, setJobs] = useState<JobApplication[] | null>(null);
    const [tailored, setTailored] = useState<Set<string>>(new Set());
    const [hasCv, setHasCv] = useState<boolean | null>(null);
    const [extension, setExtension] = useState(true);
    const [now, setNow] = useState<Date | null>(null);

    useEffect(() => {
        setNow(new Date());
        try {
            setExtension(localStorage.getItem(EXTENSION_FLAG_KEY) === "1");
        } catch {
            /* storage blocked: leave the step out */
        }
        fetchStats();
        api.get("/jobs", { params: { per_page: 200 } })
            .then((res) => setJobs(Array.isArray(res.data?.data) ? res.data.data : []))
            .catch(() => setJobs([]));
        api.get("/cv")
            .then((res) => setHasCv(Boolean(res.data?.has_cv)))
            .catch(() => {});
        api.get("/cv/tailorings")
            .then((res) => setTailored(new Set((res.data?.data ?? []).map((t: TailoringSummary) => t.job_application_id).filter(Boolean))))
            .catch(() => {});
    }, [fetchStats]);

    const first = (user?.name ?? "").trim().split(/\s+/)[0] || "there";
    const hour = now?.getHours() ?? 9;
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    const by = stats.by_status;
    const live = stats.total - by.rejected;
    const sent = stats.total - by.tracking;
    const replies = by.interview + by.offer + by.rejected;
    const scored = (jobs ?? []).filter((j) => j.cv_match_score != null);
    const average = scored.length ? Math.round(scored.reduce((sum, j) => sum + j.cv_match_score!, 0) / scored.length) : null;

    const next = useMemo(() => todos(jobs ?? [], tailored), [jobs, tailored]);
    const upcoming = useMemo(
        () =>
            (jobs ?? [])
                .map((job) => ({ job, date: parseDay(job.follow_up_date) }))
                .filter((x): x is { job: JobApplication; date: Date } => x.date !== null && daysFromToday(x.date) >= 0 && x.job.status !== "rejected")
                .sort((a, b) => a.date.getTime() - b.date.getTime())
                .slice(0, 4),
        [jobs]
    );
    const weeks = useMemo(() => {
        if (!now || !jobs) return [];
        const monday = new Date(now);
        monday.setHours(0, 0, 0, 0);
        monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
        return Array.from({ length: 8 }, (_, i) => {
            const from = new Date(monday.getTime() - (7 - i) * 7 * DAY);
            const to = from.getTime() + 7 * DAY;
            return { label: from.toLocaleDateString(undefined, { day: "numeric", month: "short" }), count: jobs.filter((j) => +new Date(j.created_at) >= +from && +new Date(j.created_at) < to).length };
        });
    }, [jobs, now]);
    const most = Math.max(1, ...weeks.map((w) => w.count));

    const steps = [
        { done: hasCv !== false, label: "Upload your CV", note: "Everything is written from it.", href: "/dashboard/profile" },
        { done: stats.total > 0, label: "Add a job you like", note: "Paste the post, or save it in Chrome.", href: "/dashboard/applications?new=true" },
        { done: extension, label: "Get the Chrome extension", note: "Save jobs from any board in one click.", href: CHROME_STORE_URL, external: true },
    ];
    const left = steps.filter((s) => !s.done);
    const settled = jobs !== null && hasCv !== null;

    return (
        <div className="space-y-12">
            <div className="flex flex-col gap-5 pt-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="font-display text-[34px] font-medium leading-[40px] tracking-[-0.035em] text-ink sm:text-[42px] sm:leading-[48px]">
                        {now ? greeting : "Hello"}, {first}.
                    </h1>
                    <p className="mt-1.5 text-base text-ink-3">{now?.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }) ?? " "}</p>
                </div>
                <div className="flex gap-3">
                    <Button icon={Sparkles} href="/dashboard/optimizer">
                        Tailor a CV
                    </Button>
                    <Button variant="primary" icon={Plus} href="/dashboard/applications?new=true">
                        Add job
                    </Button>
                </div>
            </div>

            {settled && left.length > 0 && (
                <section className="rounded-[26px] bg-brand-50 p-6 sm:p-8">
                    <h2 className="font-display text-[24px] font-medium leading-[30px] tracking-[-0.025em] text-ink">{left.length === 1 ? "One thing left to set up" : left.length === 3 ? "Let’s get you set up" : "Two things left to set up"}</h2>
                    <ol className="mt-5 grid gap-3 lg:grid-cols-3">
                        {steps.map((step) => {
                            const inner = (
                                <>
                                    <span className="min-w-0">
                                        <span className={cn("block text-base font-medium leading-6", step.done ? "text-ink-3" : "text-ink")}>{step.label}</span>
                                        <span className="block text-[15px] leading-[22px] text-ink-3">{step.done ? "Done" : step.note}</span>
                                    </span>
                                    {step.done ? <Check className="h-5 w-5 shrink-0 text-ok" strokeWidth={2.4} /> : <ArrowRight className="h-5 w-5 shrink-0 text-brand" />}
                                </>
                            );
                            const box = "flex h-full items-center justify-between gap-4 rounded-2xl px-5 py-4";
                            if (step.done) return <li key={step.label} className={cn(box, "border border-brand-200")}>{inner}</li>;
                            const live = cn(box, "bg-white outline-none transition-colors hover:bg-brand-100 focus-visible:ring-4 focus-visible:ring-brand/25");
                            return (
                                <li key={step.label}>
                                    {step.external ? (
                                        <a
                                            href={step.href}
                                            target="_blank"
                                            rel="noreferrer"
                                            className={live}
                                            onClick={() => {
                                                localStorage.setItem(EXTENSION_FLAG_KEY, "1");
                                                setExtension(true);
                                            }}
                                        >
                                            {inner}
                                        </a>
                                    ) : (
                                        <Link href={step.href} className={live}>
                                            {inner}
                                        </Link>
                                    )}
                                </li>
                            );
                        })}
                    </ol>
                </section>
            )}

            {stats.total > 0 && (
                <StatStrip
                    items={[
                        { label: "Jobs on the go", value: live, note: by.offer ? `${by.offer} with an offer` : `${by.tracking} still to apply for` },
                        { label: "Interviews", value: by.interview, note: by.interview ? "Moving right now" : "They’ll come" },
                        { label: "Reply rate", value: sent ? `${Math.round((replies / sent) * 100)}%` : "None yet", note: sent ? `${replies} of ${sent} got back to you` : "Apply to one first" },
                        { label: "Average match", value: average != null ? `${average}%` : "None yet", note: average != null ? `Across ${scored.length} ${scored.length === 1 ? "job" : "jobs"}` : "Tailor a CV to see it" },
                    ]}
                />
            )}

            {next.length > 0 && (
                <section>
                    <h2 className={heading}>Do next</h2>
                    <ul className="mt-4 grid gap-3 lg:grid-cols-2">
                        {next.map((t) => (
                            <li key={t.key} className="min-w-0">
                                <Link href={t.href} className={cn("group flex items-center justify-between gap-5 rounded-[18px] px-5 py-4 outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20", t.late ? "bg-warn-bg hover:bg-[#FBE6C8]" : "bg-soft hover:bg-brand-50")}>
                                    <span className="min-w-0">
                                        <span className="block truncate text-base font-medium leading-6 text-ink">{t.title}</span>
                                        <span className={cn("block truncate text-[15px] leading-[22px]", t.late ? "text-warn" : "text-ink-3")}>{t.note}</span>
                                    </span>
                                    <span className="flex shrink-0 items-center gap-1.5 text-[15px] font-medium text-brand">
                                        {t.action}
                                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {jobs === null ? (
                <div className="h-72 animate-pulse rounded-[22px] bg-soft" />
            ) : (
                jobs.length > 0 && (
                    <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(340px,26%)] xl:gap-14">
                        <section className="min-w-0">
                            <div className="flex items-baseline justify-between">
                                <h2 className={heading}>Latest jobs</h2>
                                <Link href="/dashboard/applications" className={quietLink}>
                                    See all {stats.total}
                                </Link>
                            </div>
                            <ul className="mt-4 divide-y divide-line border-y border-line">
                                {[...jobs]
                                    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
                                    .slice(0, 6)
                                    .map((job) => {
                                        const step = nextStep(job);
                                        return (
                                            <li key={job.id}>
                                                <Link href={`/dashboard/applications/${job.id}`} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-xl py-3.5 outline-none focus-visible:ring-4 focus-visible:ring-brand/15 md:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_104px_48px]">
                                                    <CompanyMark name={job.company} size={40} />
                                                    <span className="min-w-0">
                                                        <span className="block truncate text-base font-medium leading-6 text-ink group-hover:text-brand">{job.title}</span>
                                                        <span className="block truncate text-[15px] text-ink-3">{[job.company, job.is_remote ? "Remote" : jobPlace(job)].filter(Boolean).join(", ")}</span>
                                                    </span>
                                                    <span className={cn("hidden truncate text-[15px] md:block", step.tone === "overdue" ? "font-medium text-danger" : step.tone === "due" ? "font-medium text-warn" : "text-ink-3")}>{step.label}</span>
                                                    <span>
                                                        <StageChip status={job.status} />
                                                    </span>
                                                    <span className="hidden text-right text-base font-medium tabular-nums text-ink md:block">{job.cv_match_score != null ? `${job.cv_match_score}%` : ""}</span>
                                                </Link>
                                            </li>
                                        );
                                    })}
                            </ul>
                        </section>

                        <section>
                            <h2 className={heading}>Coming up</h2>
                            {upcoming.length === 0 ? (
                                <p className="mt-3 text-base leading-6 text-ink-3">Nothing dated yet. Set a reminder on any job and it shows here.</p>
                            ) : (
                                <ul className="mt-4 space-y-4">
                                    {upcoming.map(({ job, date }, i) => (
                                        <li key={job.id}>
                                            <Link href={`/dashboard/applications/${job.id}`} className="group flex items-center gap-4 rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-brand/15">
                                                <DateTile date={date} tone={i === 0 ? "brand" : "soft"} />
                                                <span className="min-w-0">
                                                    <span className="block truncate text-base font-medium leading-6 text-ink group-hover:text-brand">{job.follow_up_note || "Follow up"}</span>
                                                    <span className="block truncate text-[15px] text-ink-3">{job.company}</span>
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    </div>
                )
            )}

            {jobs !== null && jobs.length > 0 && (
                <div className="grid gap-12 xl:grid-cols-2 xl:gap-14">
                    <section>
                        <h2 className={heading}>Jobs added each week</h2>
                        <div className="mt-6 flex h-[190px] items-end gap-2.5 border-b border-line" role="img" aria-label={`Jobs added in the last eight weeks: ${weeks.map((w) => `${w.label}, ${w.count}`).join("; ")}`}>
                            {weeks.map((w, i) => (
                                <div key={w.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                                    {w.count > 0 && <span className="text-[15px] font-medium tabular-nums text-ink">{w.count}</span>}
                                    <div className={cn("w-full max-w-[54px] rounded-t-[9px]", i === weeks.length - 1 ? "bg-brand" : "bg-brand-200")} style={{ height: w.count ? `${(w.count / most) * 78}%` : 3 }} />
                                </div>
                            ))}
                        </div>
                        <div className="mt-2.5 flex gap-2.5">
                            {weeks.map((w, i) => (
                                <span key={w.label} className={cn("flex-1 whitespace-nowrap text-center text-sm", i === weeks.length - 1 ? "font-medium text-ink" : "text-ink-3", i % 2 === 0 && "max-sm:invisible")}>
                                    {w.label}
                                </span>
                            ))}
                        </div>
                    </section>
                    <section>
                        <div className="flex items-baseline justify-between">
                            <h2 className={heading}>Lately</h2>
                            <Link href="/dashboard/activity" className={quietLink}>
                                All activity
                            </Link>
                        </div>
                        {(notifications ?? []).length === 0 ? (
                            <p className="mt-3 text-base leading-6 text-ink-3">Reminders and finished work show up here.</p>
                        ) : (
                            <ul className="mt-4 divide-y divide-line border-y border-line">
                                {notifications.slice(0, 4).map((n) => (
                                    <li key={n.id}>
                                        <Link href={n.data?.action_url || "/dashboard/activity"} className="group flex items-start gap-3.5 py-3.5">
                                            <span className={cn("mt-[9px] h-2 w-2 shrink-0 rounded-full", n.read_at ? "bg-line-strong" : "bg-brand")} />
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-base font-medium leading-6 text-ink group-hover:text-brand">{n.data?.title}</span>
                                                <span className="block text-[15px] leading-[22px] text-ink-3">{n.data?.message}</span>
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            )}
        </div>
    );
}
