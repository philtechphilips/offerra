"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    Sparkles,
    Plus,
    Download,
    Mail,
    FileText,
    Check,
    PenLine,
    Briefcase,
    Bell,
    AlertTriangle,
    Info,
    CalendarDays,
    ChevronRight,
} from "lucide-react";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { CHROME_STORE_URL, EXTENSION_FLAG_KEY } from "@/app/lib/constants";
import { nextStep, parseDay } from "@/app/lib/jobs";
import { useAuthStore } from "@/app/store/authStore";
import { useJobStore, type JobApplication } from "@/app/store/jobStore";
import { useNotificationStore } from "@/app/store/notificationStore";
import {
    Button,
    Card,
    CardHead,
    Chip,
    CompanyMark,
    EmptyState,
    Progress,
    Segmented,
    StageChip,
    stageBar,
} from "@/components/dashboard/ui";

const EXT_KEY = EXTENSION_FLAG_KEY;

function greeting(date: Date) {
    const h = date.getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
}

function startOfWeek(d: Date) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
}

function timeAgo(value: string) {
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    const s = (Date.now() - d.getTime()) / 1000;
    if (s < 60) return "now";
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    if (s < 172800) return "Yesterday";
    if (s < 604800) return d.toLocaleDateString(undefined, { weekday: "short" });
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export default function DashboardPage() {
    const router = useRouter();
    const { user, isLoggedIn, token, _hasHydrated } = useAuthStore();
    const { stats, fetchStats } = useJobStore();
    const { notifications, fetchNotifications } = useNotificationStore();

    const [jobs, setJobs] = useState<JobApplication[]>([]);
    const [loadingJobs, setLoadingJobs] = useState(true);
    const [hasCv, setHasCv] = useState<boolean | null>(null);
    const [extensionAdded, setExtensionAdded] = useState(true);
    const [showSteps, setShowSteps] = useState(false);
    const [tableFilter, setTableFilter] = useState<"all" | "applied" | "interview" | "offer">("all");
    const [chartView, setChartView] = useState<"chart" | "table">("chart");
    const [now, setNow] = useState<Date | null>(null);

    useEffect(() => {
        if (!_hasHydrated) return;
        if (!isLoggedIn || !token) {
            router.push("/login");
            return;
        }
        setNow(new Date());
        setExtensionAdded(localStorage.getItem(EXT_KEY) === "1");
        fetchStats();
        fetchNotifications();
        api.get("/jobs", { params: { page: 1, per_page: 100 } })
            .then((res) => setJobs(Array.isArray(res.data?.data) ? res.data.data : []))
            .catch(() => setJobs([]))
            .finally(() => setLoadingJobs(false));
        api.get("/cv")
            .then((res) => setHasCv(Boolean(res.data?.has_cv)))
            .catch(() => setHasCv(null));
    }, [_hasHydrated, isLoggedIn, token, router, fetchStats, fetchNotifications]);

    const firstName = String(user?.name ?? "").trim().split(/\s+/)[0] || "there";
    const total = stats?.total ?? 0;
    const by = stats?.by_status ?? { applied: 0, tracking: 0, interview: 0, rejected: 0, offer: 0 };

    const scored = jobs.filter((j) => typeof j.cv_match_score === "number");
    const avgMatch = scored.length
        ? Math.round(scored.reduce((sum, j) => sum + (j.cv_match_score ?? 0), 0) / scored.length)
        : 0;

    const sent = total - by.tracking;
    const heardBack = by.interview + by.offer + by.rejected;
    const responseRate = sent > 0 ? Math.round((heardBack / sent) * 100) : 0;

    const upcoming = useMemo(() => {
        if (!now) return [];
        const today = new Date(now);
        today.setHours(0, 0, 0, 0);
        const weekOut = new Date(today);
        weekOut.setDate(weekOut.getDate() + 7);
        return jobs
            .map((j) => ({ job: j, date: parseDay(j.follow_up_date) }))
            .filter((x): x is { job: JobApplication; date: Date } => !!x.date && x.date >= today && x.date <= weekOut)
            .sort((a, b) => a.date.getTime() - b.date.getTime());
    }, [jobs, now]);

    const weeks = useMemo(() => {
        if (!now) return [];
        const start = startOfWeek(now);
        return Array.from({ length: 8 }, (_, i) => {
            const from = new Date(start);
            from.setDate(from.getDate() - (7 - i) * 7);
            const to = new Date(from);
            to.setDate(to.getDate() + 7);
            const count = jobs.filter((j) => {
                const d = new Date(j.created_at);
                return d >= from && d < to;
            }).length;
            return { label: from.toLocaleDateString(undefined, { month: "short", day: "numeric" }), count };
        });
    }, [jobs, now]);

    const weekMax = Math.max(1, ...weeks.map((w) => w.count));
    const weekAvg = weeks.length ? weeks.reduce((s, w) => s + w.count, 0) / weeks.length : 0;
    const thisWeek = weeks[weeks.length - 1]?.count ?? 0;
    const isBest = thisWeek > 0 && thisWeek === weekMax;

    const steps = [
        { done: hasCv === true, label: "Upload your CV", title: "upload your CV", href: "/dashboard/profile" },
        { done: Boolean(user?.public_profile_enabled && user?.username), label: "Set up your public profile", title: "set up your public profile", href: "/dashboard/profile#public-profile" },
        { done: total > 0, label: "Track your first job", title: "track your first job", href: "/dashboard/applications?new=true" },
        { done: extensionAdded, label: "Add the Chrome extension", title: "add the Chrome extension", href: CHROME_STORE_URL },
    ];
    const doneCount = steps.filter((s) => s.done).length;
    const nextSetup = steps.find((s) => !s.done);

    const tableRows = jobs.filter((j) => tableFilter === "all" || j.status === tableFilter).slice(0, 6);

    const pipeline = [
        { key: "tracking", label: "Tracking", count: by.tracking },
        { key: "applied", label: "Applied", count: by.applied },
        { key: "interview", label: "Interview", count: by.interview },
        { key: "offer", label: "Offer", count: by.offer },
    ];

    const markExtension = () => {
        localStorage.setItem(EXT_KEY, "1");
        setExtensionAdded(true);
    };

    if (!isLoggedIn || !token) return null;

    return (
        <div className="space-y-6">
            {/* Page head */}
            <div data-reveal className="flex flex-col gap-4 pt-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1.5">
                    <h1 className="text-[28px] font-medium leading-[34px] tracking-[-0.025em] text-ink sm:text-[32px] sm:leading-[38px]">
                        {now ? greeting(now) : "Welcome"}, {firstName}.
                    </h1>
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm text-ink-3">
                            {now?.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
                        </span>
                        {upcoming.length > 0 && (
                            <Chip tone="amber">
                                {upcoming.length} follow-up{upcoming.length === 1 ? "" : "s"} due this week
                            </Chip>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <Button icon={Sparkles} href="/dashboard/optimizer">
                        Optimize CV
                    </Button>
                    <Button variant="primary" icon={Plus} href="/dashboard/applications?new=true">
                        Add job
                    </Button>
                </div>
            </div>

            {/* Setup banner */}
            {nextSetup && (
                <div data-reveal className="rounded-2xl bg-night text-white">
                    <div className="flex flex-col gap-5 px-6 py-5 md:flex-row md:items-center">
                        <div className="flex flex-1 items-center gap-5">
                            <div className="relative h-12 w-12 shrink-0">
                                <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90">
                                    <circle cx="24" cy="24" r="21" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
                                    <circle
                                        cx="24"
                                        cy="24"
                                        r="21"
                                        fill="none"
                                        stroke="#fff"
                                        strokeWidth="3"
                                        strokeLinecap="round"
                                        strokeDasharray={2 * Math.PI * 21}
                                        strokeDashoffset={2 * Math.PI * 21 * (1 - doneCount / steps.length)}
                                    />
                                </svg>
                                <span className="absolute inset-0 flex items-center justify-center text-[13px] font-semibold">
                                    {doneCount}/{steps.length}
                                </span>
                            </div>
                            <div className="min-w-0">
                                <div className="text-base font-semibold leading-[22px]">
                                    {steps.length - doneCount === 1 ? "One step left" : `${steps.length - doneCount} steps left`}:{" "}
                                    {nextSetup.title}
                                </div>
                                <p className="mt-1 text-sm leading-5 text-white/70">
                                    {nextSetup === steps[3]
                                        ? "Add the extension and Offerra saves every job you look at — no copy-paste."
                                        : "Finish setting up so Offerra can track, tailor and remind for you."}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-5">
                            {nextSetup === steps[3] ? (
                                <a
                                    href={CHROME_STORE_URL}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={markExtension}
                                    className="inline-flex h-[42px] items-center gap-2 rounded-[10px] bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-white/90"
                                >
                                    <Download className="h-4 w-4" />
                                    Add to Chrome
                                </a>
                            ) : (
                                <Button variant="light" href={nextSetup.href}>
                                    {nextSetup.label}
                                </Button>
                            )}
                            <button
                                onClick={() => setShowSteps((v) => !v)}
                                className="text-sm font-medium text-white/80 transition-colors hover:text-white"
                            >
                                {showSteps ? "Hide steps" : "See all steps"}
                            </button>
                        </div>
                    </div>
                    {showSteps && (
                        <div className="grid gap-2 border-t border-white/10 px-6 py-4 sm:grid-cols-2 lg:grid-cols-4">
                            {steps.map((s, i) => (
                                <a
                                    key={s.label}
                                    href={s.href}
                                    target={i === 3 ? "_blank" : undefined}
                                    rel={i === 3 ? "noreferrer" : undefined}
                                    onClick={i === 3 ? markExtension : undefined}
                                    className="flex items-center gap-2.5 rounded-[10px] bg-white/5 px-3 py-2.5 text-sm text-white/90 hover:bg-white/10"
                                >
                                    <span
                                        className={cn(
                                            "flex h-5 w-5 items-center justify-center rounded-full",
                                            s.done ? "bg-ok-dot text-white" : "border border-white/30"
                                        )}
                                    >
                                        {s.done && <Check className="h-3 w-3" strokeWidth={3} />}
                                    </span>
                                    <span className={cn(s.done && "text-white/50 line-through")}>{s.label}</span>
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="flex flex-col gap-2.5 px-5 py-[18px]">
                    <span className="text-sm text-ink-3">Total jobs</span>
                    <span className="text-[32px] font-medium leading-[38px] tracking-[-0.02em] text-ink">{total}</span>
                    <div className="flex h-1.5 gap-[3px] overflow-hidden rounded-[3px] bg-soft">
                        {total > 0 &&
                            (["applied", "interview", "offer"] as const).map((k) =>
                                by[k] > 0 ? (
                                    <div key={k} className={cn("h-full rounded-[3px]", stageBar[k])} style={{ width: `${(by[k] / total) * 100}%` }} />
                                ) : null
                            )}
                    </div>
                    <span className="text-[13px] leading-[18px] text-ink-4">
                        {by.applied} applied · {by.interview} interviewing · {by.offer} offer{by.offer === 1 ? "" : "s"}
                    </span>
                </Card>
                <Card className="flex flex-col gap-2.5 px-5 py-[18px]">
                    <span className="text-sm text-ink-3">Interviews</span>
                    <span className="text-[32px] font-medium leading-[38px] tracking-[-0.02em] text-ink">{by.interview}</span>
                    <Progress value={total ? (by.interview / total) * 100 : 0} barClass="bg-warn-dot" />
                    <span className="text-[13px] leading-[18px] text-ink-4">
                        {total ? `${Math.round((by.interview / total) * 100)}% of your jobs` : "None yet"}
                    </span>
                </Card>
                <Card className="flex flex-col gap-2.5 px-5 py-[18px]">
                    <span className="text-sm text-ink-3">Response rate</span>
                    <span className="text-[32px] font-medium leading-[38px] tracking-[-0.02em] text-ink">{responseRate}%</span>
                    <Progress value={responseRate} barClass="bg-ok-dot" />
                    <span className="text-[13px] leading-[18px] text-ink-4">
                        {heardBack} repl{heardBack === 1 ? "y" : "ies"} from {sent} application{sent === 1 ? "" : "s"}
                    </span>
                </Card>
                <Card className="flex flex-col gap-2.5 px-5 py-[18px]">
                    <span className="text-sm text-ink-3">Average CV match</span>
                    <span className="text-[32px] font-medium leading-[38px] tracking-[-0.02em] text-ink">
                        {scored.length ? `${avgMatch}%` : "—"}
                    </span>
                    <Progress value={avgMatch} />
                    <span className="text-[13px] leading-[18px] text-ink-4">
                        {scored.length ? `Across your last ${scored.length} scored job${scored.length === 1 ? "" : "s"}` : "Score a job to see your match"}
                    </span>
                </Card>
            </div>

            {/* Latest applications + side cards */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_352px]">
                <Card className="self-start overflow-hidden">
                    <CardHead
                        className="flex-wrap px-5 pb-4 pt-[18px]"
                        title="Latest applications"
                        subtitle="Your most recent roles and what’s next"
                        action={
                            <Segmented
                                value={tableFilter}
                                onChange={setTableFilter}
                                options={[
                                    { value: "all", label: "All" },
                                    { value: "applied", label: "Applied" },
                                    { value: "interview", label: "Interview" },
                                    { value: "offer", label: "Offer" },
                                ]}
                            />
                        }
                    />
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] text-left">
                            <thead>
                                <tr className="border-y border-line bg-soft text-xs font-medium text-ink-4">
                                    <th className="px-5 py-2.5 font-medium">Role</th>
                                    <th className="px-2 py-2.5 font-medium">Stage</th>
                                    <th className="px-2 py-2.5 font-medium">Match</th>
                                    <th className="px-5 py-2.5 font-medium">Next step</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tableRows.map((job) => (
                                    <tr
                                        key={job.id}
                                        onClick={() => router.push(`/dashboard/applications?view=${job.id}`)}
                                        className="cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-soft/50"
                                    >
                                        <td className="px-5 py-[13px]">
                                            <div className="flex items-center gap-3">
                                                <CompanyMark name={job.company} />
                                                <div className="min-w-0">
                                                    <div className="truncate text-sm font-medium leading-5 text-ink">{job.title}</div>
                                                    <div className="truncate text-[13px] leading-[18px] text-ink-3">
                                                        {[job.company, job.is_remote ? "Remote" : job.location].filter(Boolean).join(" · ")}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-2">
                                            <StageChip status={job.status} />
                                        </td>
                                        <td className="px-2 font-mono text-[13px] font-medium text-ink-2">
                                            {typeof job.cv_match_score === "number" ? `${job.cv_match_score}%` : "—"}
                                        </td>
                                        <td className="max-w-[220px] truncate px-5 text-[13px] text-ink-2">{nextStep(job).label}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {!loadingJobs && tableRows.length === 0 && (
                            <EmptyState
                                icon={Briefcase}
                                title={tableFilter === "all" ? "No jobs tracked yet" : `No jobs in ${tableFilter}`}
                                body="Save a role from any job board with the extension, or add one by hand."
                                action={
                                    <Button variant="primary" icon={Plus} href="/dashboard/applications?new=true">
                                        Add job
                                    </Button>
                                }
                            />
                        )}
                    </div>
                    <div className="flex items-center justify-between border-t border-line px-5 py-3.5 text-[13px]">
                        <span className="text-ink-4">
                            Showing {tableRows.length} of {tableFilter === "all" ? total : by[tableFilter]}, most recent first
                        </span>
                        <Link href="/dashboard/applications" className="font-medium text-brand hover:underline">
                            View all jobs ›
                        </Link>
                    </div>
                </Card>

                <div className="space-y-6">
                    <Card className="p-5">
                        <CardHead title="Where you stand" subtitle="Your pipeline at a glance" action={<Chip>{total} jobs</Chip>} />
                        <div className="mt-4 space-y-3.5">
                            {pipeline.map((p) => (
                                <div key={p.key} className="space-y-2">
                                    <div className="flex justify-between text-[13px] leading-[18px]">
                                        <span className="text-ink-2">{p.label}</span>
                                        <span className="font-medium text-ink">{p.count}</span>
                                    </div>
                                    <Progress value={total ? (p.count / total) * 100 : 0} barClass={stageBar[p.key]} className="h-1" />
                                </div>
                            ))}
                        </div>
                    </Card>

                    <Card className="p-5">
                        <CardHead title="Coming up" action={<span className="text-[13px] text-ink-4">Next 7 days</span>} />
                        <div className="mt-3">
                            {upcoming.length === 0 ? (
                                <p className="py-6 text-center text-[13px] text-ink-4">No follow-ups due this week.</p>
                            ) : (
                                upcoming.slice(0, 3).map(({ job, date }) => (
                                    <Link
                                        key={job.id}
                                        href={`/dashboard/applications?view=${job.id}`}
                                        className="flex items-center gap-3 border-b border-line py-3 last:border-0"
                                    >
                                        <span className="flex h-[46px] w-[46px] shrink-0 flex-col items-center justify-center rounded-[10px] bg-brand text-white">
                                            <span className="text-[10px] font-semibold uppercase leading-3 tracking-wide">
                                                {date.toLocaleDateString(undefined, { month: "short" })}
                                            </span>
                                            <span className="text-lg font-semibold leading-5">{date.getDate()}</span>
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block truncate text-sm font-medium leading-5 text-ink">
                                                {job.company} · {job.follow_up_note || "Follow up"}
                                            </span>
                                            <span className="block truncate text-[13px] leading-[18px] text-ink-3">{job.title}</span>
                                        </span>
                                    </Link>
                                ))
                            )}
                        </div>
                        <Link href="/dashboard/interviews" className="mt-2 inline-block text-[13px] font-medium text-brand hover:underline">
                            Open interviews ›
                        </Link>
                    </Card>
                </div>
            </div>

            {/* Weekly chart + activity */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Card className="p-5">
                    <CardHead
                        title="Applications per week"
                        subtitle="Last 8 weeks"
                        action={
                            <Segmented
                                value={chartView}
                                onChange={setChartView}
                                options={[
                                    { value: "chart", label: "Chart" },
                                    { value: "table", label: "Table" },
                                ]}
                            />
                        }
                    />
                    <div className="mt-5 flex gap-10">
                        <div>
                            <div className="text-2xl font-medium tracking-tight text-ink">{weekAvg.toFixed(1)}</div>
                            <div className="text-[13px] text-ink-3">Average per week</div>
                        </div>
                        <div>
                            <div className="text-2xl font-medium tracking-tight text-ink">{thisWeek}</div>
                            <div className="text-[13px] text-ink-3">This week{isBest ? " · best so far" : ""}</div>
                        </div>
                    </div>
                    {chartView === "chart" ? (
                        <div className="mt-6 flex h-[170px] items-end gap-3">
                            {weeks.map((w, i) => (
                                <div key={w.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                                    <div
                                        title={`${w.count} jobs`}
                                        className={cn("w-full rounded-md", i === weeks.length - 1 ? "bg-brand" : "bg-brand-200")}
                                        style={{ height: `${Math.max(6, (w.count / weekMax) * 130)}px` }}
                                    />
                                    <span className="whitespace-nowrap text-xs text-ink-4">{w.label}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="mt-5 divide-y divide-line rounded-xl border border-line">
                            {[...weeks].reverse().map((w) => (
                                <div key={w.label} className="flex justify-between px-4 py-2 text-[13px]">
                                    <span className="text-ink-3">Week of {w.label}</span>
                                    <span className="font-mono font-medium text-ink">{w.count}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>

                <Card className="p-5">
                    <CardHead
                        title="Recent activity"
                        subtitle="What Offerra did for you lately"
                        action={
                            <Link href="/dashboard/activity" className="text-[13px] font-medium text-brand hover:underline">
                                See all ›
                            </Link>
                        }
                    />
                    <div className="mt-3">
                        {(notifications ?? []).length === 0 ? (
                            <EmptyState icon={Bell} title="Nothing yet" body="Saved jobs, Gmail updates and AI results show up here." />
                        ) : (
                            (notifications ?? []).slice(0, 5).map((n) => {
                                const type = n?.data?.type ?? "info";
                                const tile =
                                    type === "success"
                                        ? { cls: "bg-ok-bg text-ok", Icon: Check }
                                        : type === "warning"
                                          ? { cls: "bg-warn-bg text-warn", Icon: AlertTriangle }
                                          : type === "error"
                                            ? { cls: "bg-danger-bg text-danger", Icon: AlertTriangle }
                                            : { cls: "bg-brand-50 text-brand", Icon: Info };
                                const title = n?.data?.title ?? "Notification";
                                const lower = title.toLowerCase();
                                const Icon = lower.includes("gmail") || lower.includes("email")
                                    ? Mail
                                    : lower.includes("cv") || lower.includes("resume")
                                      ? Sparkles
                                      : lower.includes("cover") || lower.includes("letter")
                                        ? FileText
                                        : lower.includes("sign")
                                          ? PenLine
                                          : lower.includes("interview")
                                            ? CalendarDays
                                            : tile.Icon;
                                const body = (
                                    <>
                                        <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", tile.cls)}>
                                            <Icon className="h-4 w-4" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-medium leading-5 text-ink">{title}</span>
                                            <span className="block truncate text-[13px] leading-[18px] text-ink-3">{n?.data?.message}</span>
                                        </span>
                                        <span className="shrink-0 text-xs text-ink-4">{n?.created_at ? timeAgo(n.created_at) : ""}</span>
                                        {n?.data?.action_url && <ChevronRight className="h-4 w-4 shrink-0 text-ink-4" />}
                                    </>
                                );
                                return n?.data?.action_url ? (
                                    <Link key={n.id} href={n.data.action_url} className="flex items-center gap-3.5 border-b border-line py-3 last:border-0">
                                        {body}
                                    </Link>
                                ) : (
                                    <div key={n.id} className="flex items-center gap-3.5 border-b border-line py-3 last:border-0">
                                        {body}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </Card>
            </div>
        </div>
    );
}
