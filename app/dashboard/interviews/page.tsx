"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import type { ComponentType, ReactNode } from "react";
import {
    Briefcase,
    CalendarDays,
    Check,
    Clock,
    Loader2,
    Mail,
    MapPin,
    Mic,
    Search,
    Sparkles,
    TrendingUp,
    Video,
    Zap,
} from "lucide-react";
import { useJobStore, type JobApplication } from "@/app/store/jobStore";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { daysFromToday, parseDay, shortAgo } from "@/app/lib/jobs";
import { Button, Card, Chip, CompanyMark, PageHead, Progress, Ring, EmptyState } from "@/components/dashboard/ui";

interface PaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    has_more: boolean;
}

/** The practice session the Practice page keeps in this browser. */
const PREP_STORAGE_KEY = "offerra-interview-prep-v1";

type StoredPrep = {
    linkedJobId: string | null;
    questions: string[];
};

function readStoredPrep(): StoredPrep | null {
    if (typeof window === "undefined") return null;
    try {
        const raw = localStorage.getItem(PREP_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        const guide = Array.isArray(parsed?.result?.prep_guide) ? parsed.result.prep_guide : [];
        return {
            linkedJobId: parsed?.linkedJobId ? String(parsed.linkedJobId) : null,
            questions: guide.map((g: { question?: string }) => String(g?.question ?? "")).filter(Boolean),
        };
    } catch {
        return null;
    }
}

function shortDate(d: Date) {
    return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

function relativeDay(d: Date) {
    const diff = daysFromToday(d);
    if (diff === 0) return "today";
    if (diff === 1) return "tomorrow";
    return shortDate(d);
}

function longDate(d: Date) {
    return d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
}

/** A small chip for when the next step on a job is due. */
function dateChip(job: JobApplication): { label: string; tone: "red" | "amber" | "blue" | "gray" } | null {
    const d = parseDay(job.follow_up_date);
    if (!d) return null;
    const diff = daysFromToday(d);
    if (diff < 0) return { label: "Overdue", tone: "red" };
    if (diff === 0) return { label: "Today", tone: "amber" };
    if (diff === 1) return { label: "Tomorrow", tone: "amber" };
    if (diff < 7) return { label: d.toLocaleDateString(undefined, { weekday: "long" }), tone: "blue" };
    return { label: d.toLocaleDateString(undefined, { day: "numeric", month: "short" }), tone: "gray" };
}

function capitalise(value?: string | null) {
    const v = String(value ?? "").replace(/[-_]/g, " ").trim();
    return v ? v[0].toUpperCase() + v.slice(1) : "";
}

const statTone = {
    amber: "bg-warn-bg text-warn",
    blue: "bg-brand-50 text-brand",
    violet: "bg-violet-bg text-violet",
    green: "bg-ok-bg text-ok",
};

function StatTile({
    icon: Icon,
    tone,
    label,
    value,
    sub,
}: {
    icon: ComponentType<{ className?: string }>;
    tone: keyof typeof statTone;
    label: string;
    value: ReactNode;
    sub: ReactNode;
}) {
    return (
        <Card className="flex flex-col gap-3 px-5 py-[18px]">
            <span className={cn("flex h-[34px] w-[34px] items-center justify-center rounded-[10px]", statTone[tone])}>
                <Icon className="h-[17px] w-[17px]" />
            </span>
            <div className="space-y-0.5">
                <div className="text-sm leading-5 text-ink-3">{label}</div>
                <div className="text-[30px] font-medium leading-9 tracking-[-0.02em] text-ink">{value}</div>
                <div className="truncate text-[13px] leading-[18px] text-ink-4">{sub}</div>
            </div>
        </Card>
    );
}

function MetaRow({ icon: Icon, children, muted }: { icon: ComponentType<{ className?: string }>; children: ReactNode; muted?: boolean }) {
    return (
        <div className="flex min-w-0 items-center gap-2">
            <Icon className="h-[15px] w-[15px] shrink-0 text-ink-3" />
            <span className={cn("truncate text-[13px] leading-[18px]", muted ? "text-ink-4" : "text-ink-2")}>{children}</span>
        </div>
    );
}

function RoundCard({ job }: { job: JobApplication }) {
    const chip = dateChip(job);
    const date = parseDay(job.follow_up_date);
    const score = job.cv_match_score;
    const place = job.is_remote ? (job.location ? `${job.location} · Remote` : "Remote") : job.location;
    const details = [capitalise(job.type), job.salary].filter(Boolean).join(" · ");

    return (
        <Card className="flex flex-col gap-4 p-5">
            <div className="flex items-center gap-3">
                <CompanyMark name={job.company} size={40} className="rounded-[11px] text-base" />
                <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-semibold leading-5 text-ink">{job.company}</div>
                    <div className="mt-px truncate text-[13px] leading-[18px] text-ink-3">{job.title}</div>
                </div>
                {chip && <Chip tone={chip.tone}>{chip.label}</Chip>}
            </div>

            <div className="space-y-2 rounded-xl bg-soft p-3.5">
                <MetaRow icon={CalendarDays} muted={!date}>
                    {date ? [shortDate(date), job.follow_up_note].filter(Boolean).join(" · ") : "No date set yet"}
                </MetaRow>
                <MetaRow icon={job.is_remote ? Video : MapPin} muted={!place}>
                    {place || "Location not set"}
                </MetaRow>
                <MetaRow icon={Briefcase}>{details || `Added ${shortAgo(job.created_at) === "Today" ? "today" : `${shortAgo(job.created_at)} ago`}`}</MetaRow>
            </div>

            <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                    <span className="text-[13px] leading-[18px] text-ink-3">CV match</span>
                    <span className="font-mono text-[13px] font-medium leading-[18px] text-ink">{score != null ? `${score}%` : "—"}</span>
                </div>
                <Progress value={score ?? 0} barClass={score != null && score >= 75 ? "bg-ok-dot" : "bg-brand"} />
            </div>

            <div className="mt-auto grid grid-cols-2 gap-2">
                <Button size="sm" icon={Mic} href={`/dashboard/prep?job=${job.id}`} className="h-[34px] rounded-[10px]">
                    Practice
                </Button>
                <Button size="sm" href={`/dashboard/applications?view=${job.id}`} className="h-[34px] rounded-[10px]">
                    Details
                </Button>
            </div>
        </Card>
    );
}

export default function InterviewsPage() {
    const { stats, fetchStats } = useJobStore();
    const [search, setSearch] = useState("");
    const [interviewJobs, setInterviewJobs] = useState<JobApplication[]>([]);
    const [meta, setMeta] = useState<PaginationMeta | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [allInterviews, setAllInterviews] = useState<JobApplication[] | null>(null);
    const [storedPrep, setStoredPrep] = useState<StoredPrep | null>(null);
    const observerTarget = useRef<HTMLDivElement>(null);

    const fetchInterviews = useCallback(
        async (page = 1, replace = true) => {
            if (replace) setIsLoading(true);
            else setIsLoadingMore(true);
            try {
                const response = await api.get("/jobs", {
                    params: {
                        page: String(page),
                        per_page: "15",
                        status: "interview",
                        ...(search ? { search } : {}),
                    },
                });
                const newMeta = response.data?.meta ?? null;
                const list = Array.isArray(response.data?.data) ? response.data.data : [];
                setMeta(newMeta);
                setInterviewJobs((prev) => (replace ? list : [...prev, ...list]));
            } catch {
                // The global handler shows an error toast when needed.
            } finally {
                setIsLoading(false);
                setIsLoadingMore(false);
            }
        },
        [search]
    );

    useEffect(() => {
        fetchStats();
        setStoredPrep(readStoredPrep());
        // One unfiltered read of every interview, for the summary cards.
        api.get("/jobs", { params: { page: "1", per_page: "100", status: "interview" } })
            .then((res) => setAllInterviews(Array.isArray(res.data?.data) ? res.data.data : []))
            .catch(() => setAllInterviews([]));
    }, [fetchStats]);

    // Debounced search refetch
    useEffect(() => {
        const t = setTimeout(() => fetchInterviews(1, true), 300);
        return () => clearTimeout(t);
    }, [search, fetchInterviews]);

    // Infinite scroll
    useEffect(() => {
        const target = observerTarget.current;
        if (!target) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && meta?.has_more && !isLoadingMore && !isLoading) {
                    fetchInterviews((meta.current_page ?? 1) + 1, false);
                }
            },
            { rootMargin: "120px", threshold: 0.1 }
        );
        observer.observe(target);
        return () => observer.unobserve(target);
    }, [meta?.has_more, meta?.current_page, isLoadingMore, isLoading, fetchInterviews]);

    const summary = useMemo(() => {
        const list = allInterviews ?? [];
        const dated = list
            .map((job) => ({ job, date: parseDay(job.follow_up_date) }))
            .filter((x): x is { job: JobApplication; date: Date } => !!x.date);
        const upcoming = dated.filter((x) => daysFromToday(x.date) >= 0).sort((a, b) => a.date.getTime() - b.date.getTime());
        const thisWeek = upcoming.filter((x) => daysFromToday(x.date) < 7);
        const companies = new Set(list.map((j) => j.company?.trim().toLowerCase()).filter(Boolean)).size;
        const scored = list
            .filter((j) => j.cv_match_score != null)
            .sort((a, b) => (b.cv_match_score ?? 0) - (a.cv_match_score ?? 0));
        // The next interview: the soonest dated one, otherwise the newest.
        const focus = upcoming[0]?.job ?? list[0] ?? null;
        return { upcoming, thisWeek, companies, scored, focus };
    }, [allInterviews]);

    const by = stats?.by_status ?? { applied: 0, tracking: 0, interview: 0, rejected: 0, offer: 0 };
    const total = by.interview;
    const sent = (stats?.total ?? 0) - by.tracking;
    const successRate = sent > 0 ? Math.round(((by.interview + by.offer) / sent) * 100) : null;
    const withScore = stats?.interview_insights?.with_score ?? 0;
    const avgMatch = stats?.interview_insights?.avg_match_score ?? 0;
    const highMatch = stats?.interview_insights?.high_match ?? 0;

    const focus = summary.focus;
    const focusDate = parseDay(focus?.follow_up_date);
    const focusLine = focus
        ? [
              focusDate ? [focus.follow_up_note, longDate(focusDate)].filter(Boolean).join(" · ") : null,
              focus.is_remote ? "Remote" : focus.location,
              focus.cv_match_score != null ? `${focus.cv_match_score}% CV match` : null,
          ]
              .filter(Boolean)
              .join(" · ")
        : "";

    // Points to prepare: saved practice questions first, then the CV match notes, then general advice.
    const strategy = useMemo(() => {
        if (!focus) return { ai: false, points: [] as string[] };
        if (storedPrep?.linkedJobId === String(focus.id) && storedPrep.questions.length) {
            return { ai: true, points: storedPrep.questions.slice(0, 3).map((q) => `Expect: ${q}`) };
        }
        const d = focus.cv_match_details;
        const fromMatch = [
            d?.strengths?.[0] ? `Lead with ${d.strengths[0].replace(/\.$/, "")}.` : null,
            d?.gaps?.[0] ? `Be ready to talk about ${d.gaps[0].replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase())}.` : null,
            d?.tip ?? null,
        ].filter((p): p is string => !!p);
        if (fromMatch.length) return { ai: true, points: fromMatch.slice(0, 3) };
        return {
            ai: false,
            points: [
                "Read the job description again and note the three skills they ask for most.",
                "Prepare a STAR story for each of those skills.",
                "Write down three questions to ask about the team and how success is measured.",
            ],
        };
    }, [focus, storedPrep]);

    const summaryLoading = allInterviews === null;

    return (
        <div className="w-full space-y-6 pb-12">
            <PageHead
                title="Interviews"
                subtitle="Your active rounds, and everything you need to walk in ready."
                actions={
                    <>
                        <Button icon={Briefcase} href="/dashboard/applications?status=interview">
                            All applications
                        </Button>
                        <Button variant="primary" icon={Mic} href="/dashboard/prep">
                            Start practice
                        </Button>
                    </>
                }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile
                    icon={CalendarDays}
                    tone="amber"
                    label="Active interviews"
                    value={total}
                    sub={
                        summary.companies > 0
                            ? `Across ${summary.companies} ${summary.companies === 1 ? "company" : "companies"}`
                            : "Move a job to Interview to start"
                    }
                />
                <StatTile
                    icon={Clock}
                    tone="blue"
                    label="This week"
                    value={summary.thisWeek.length}
                    sub={summary.upcoming[0] ? `Next: ${relativeDay(summary.upcoming[0].date)}` : "No dates set"}
                />
                <StatTile
                    icon={Zap}
                    tone="violet"
                    label="Strong matches"
                    value={highMatch}
                    sub={withScore > 0 ? `70%+ CV match, of ${withScore} scored` : "No CV matches run yet"}
                />
                <StatTile
                    icon={TrendingUp}
                    tone="green"
                    label="Success rate"
                    value={successRate != null ? `${successRate}%` : "—"}
                    sub="Applications to interview"
                />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_352px]">
                {/* Strategy for the next interview */}
                <div className="flex min-h-[320px] flex-col gap-[18px] rounded-2xl bg-ink p-7 text-white">
                    {summaryLoading ? (
                        <div className="flex flex-1 items-center justify-center">
                            <Loader2 className="h-5 w-5 animate-spin text-white/60" />
                        </div>
                    ) : focus ? (
                        <>
                            <Chip tone="dark" icon={Sparkles} className="self-start bg-white/12 px-2.5 py-[5px]">
                                {strategy.ai ? "AI strategy for your next interview" : "Your next interview"}
                            </Chip>
                            <div className="space-y-1.5">
                                <h2 className="text-[22px] font-medium leading-7 tracking-[-0.015em]">
                                    {focus.company} · {focus.title}
                                </h2>
                                {focusLine && <p className="text-sm leading-5 text-white/70">{focusLine}</p>}
                            </div>
                            <ul className="space-y-2.5">
                                {strategy.points.map((point, i) => (
                                    <li key={i} className="flex gap-2.5 text-sm leading-[21px] text-white/90">
                                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#8FA8FF]" />
                                        <span>{point}</span>
                                    </li>
                                ))}
                            </ul>
                            <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
                                <Button variant="light" icon={Mic} href={`/dashboard/prep?job=${focus.id}`}>
                                    Start practice
                                </Button>
                                <Button variant="outline-light" href={`/dashboard/applications?view=${focus.id}`} className="h-11 border-[#4A4A5C]">
                                    View job
                                </Button>
                            </div>
                        </>
                    ) : (
                        <>
                            <Chip tone="dark" icon={Sparkles} className="self-start bg-white/12 px-2.5 py-[5px]">
                                Interview prep
                            </Chip>
                            <div className="space-y-1.5">
                                <h2 className="text-[22px] font-medium leading-7 tracking-[-0.015em]">No interviews yet</h2>
                                <p className="max-w-lg text-sm leading-5 text-white/70">
                                    When a job moves to Interview on your board, a prep plan for it shows up here.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
                                <Button variant="light" icon={Briefcase} href="/dashboard/applications">
                                    Open my jobs
                                </Button>
                                <Button variant="outline-light" icon={Mic} href="/dashboard/prep" className="h-11 border-[#4A4A5C]">
                                    Practice anyway
                                </Button>
                            </div>
                        </>
                    )}
                </div>

                {/* CV match readiness */}
                <Card className="flex flex-col items-center gap-4 p-6">
                    <Ring
                        value={withScore > 0 ? avgMatch : 0}
                        size={104}
                        label={<span className="text-[28px] font-semibold leading-9">{withScore > 0 ? `${avgMatch}%` : "—"}</span>}
                    />
                    <div className="text-center">
                        <div className="text-base font-semibold leading-[22px] text-ink">CV match score</div>
                        <div className="mt-0.5 text-[13px] leading-[18px] text-ink-3">
                            {withScore > 0
                                ? `Average across ${withScore} ${withScore === 1 ? "interview" : "interviews"}`
                                : "Run a CV match on a job to see it here"}
                        </div>
                    </div>
                    {summary.scored.length > 0 && (
                        <div className="w-full space-y-3">
                            {summary.scored.slice(0, 3).map((job) => (
                                <div key={job.id} className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="truncate text-[13px] leading-[18px] text-ink-2">{job.company}</span>
                                        <span className="font-mono text-[13px] font-medium leading-[18px] text-ink">{job.cv_match_score}%</span>
                                    </div>
                                    <Progress value={job.cv_match_score ?? 0} />
                                </div>
                            ))}
                        </div>
                    )}
                    <Button icon={Zap} href="/dashboard/optimizer" className="mt-auto h-11 w-full">
                        Boost my score
                    </Button>
                </Card>
            </div>

            {/* Active rounds */}
            <div className="space-y-6">
                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <h2 className="text-lg font-semibold leading-6 tracking-[-0.01em] text-ink">Active rounds</h2>
                        {summary.upcoming.length > 0 && <Chip tone="blue">{summary.upcoming.length} upcoming</Chip>}
                    </div>
                    <div className="relative w-full sm:w-60">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-4" />
                        <input
                            type="text"
                            placeholder="Filter by company"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-9 w-full rounded-[10px] border border-line bg-white pl-[33px] pr-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-4 focus:border-brand focus:ring-4 focus:ring-brand/10"
                        />
                    </div>
                </div>

                {isLoading ? (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="h-[292px] animate-pulse rounded-2xl border border-line bg-white" />
                        ))}
                    </div>
                ) : interviewJobs.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {interviewJobs.map((job) => (
                            <RoundCard key={job.id} job={job} />
                        ))}
                    </div>
                ) : (
                    <Card>
                        <EmptyState
                            icon={CalendarDays}
                            title={search ? "No interviews match that search" : "No active interviews"}
                            body={
                                search
                                    ? "Try another company or job title."
                                    : "Move a job to the Interview column on your board and it shows up here."
                            }
                            action={
                                !search && (
                                    <Button variant="primary" href="/dashboard/applications">
                                        Open my jobs
                                    </Button>
                                )
                            }
                        />
                    </Card>
                )}

                {(meta?.has_more || isLoadingMore) && (
                    <div ref={observerTarget} className="flex justify-center py-4">
                        {isLoadingMore && <Loader2 className="h-4 w-4 animate-spin text-brand" />}
                    </div>
                )}
            </div>

            {/* Tips */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Card className="flex gap-3.5 p-[18px]">
                    <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-ok-bg text-ok">
                        <Video className="h-[17px] w-[17px]" />
                    </span>
                    <div className="space-y-[3px]">
                        <div className="text-sm font-semibold leading-5 text-ink">Video setup</div>
                        <p className="text-[13px] leading-[19px] text-ink-3">
                            Camera at eye level, light from the front and a clean background. It changes how professional you come
                            across.
                        </p>
                    </div>
                </Card>
                <Card className="flex gap-3.5 p-[18px]">
                    <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-warn-bg text-warn">
                        <Mail className="h-[17px] w-[17px]" />
                    </span>
                    <div className="space-y-[3px]">
                        <div className="text-sm font-semibold leading-5 text-ink">Follow-up rule</div>
                        <p className="text-[13px] leading-[19px] text-ink-3">
                            Send a thank-you note within 12 hours and mention something specific from the conversation.
                        </p>
                    </div>
                </Card>
            </div>
        </div>
    );
}
