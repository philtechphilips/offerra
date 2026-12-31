"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays } from "lucide-react";
import api from "@/app/lib/api";
import { daysFromToday, jobPlace, parseDay } from "@/app/lib/jobs";
import { readiness, type Question } from "@/app/lib/practice";
import { cn } from "@/app/lib/utils";
import type { JobApplication } from "@/app/store/jobStore";
import { DateTile } from "@/components/dashboard/DateTile";
import { Button, CompanyMark, EmptyState, PageHead } from "@/components/dashboard/ui";
import type { Draft } from "@/components/dashboard/Writer";

type Round = { job: JobApplication; date: Date | null; days: number | null; guide: Draft | null; ready: number; questions: Question[] };

function dayName(days: number, date: Date) {
    if (days === 0) return "Today";
    if (days === 1) return "Tomorrow";
    if (days < 0) return `${-days} ${days === -1 ? "day" : "days"} ago`;
    return date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
}

export default function InterviewsPage() {
    const [rounds, setRounds] = useState<Round[] | null>(null);

    useEffect(() => {
        const list = (path: string, params: object) => api.get(path, { params }).then((r) => r.data?.data ?? []).catch(() => []);
        Promise.all([list("/jobs", { status: "interview", per_page: 200 }), list("/drafts", { kind: "interview_prep" })]).then(([jobs, drafts]: [JobApplication[], Draft[]]) => {
            const all = jobs.map((job): Round => {
                const date = parseDay(job.follow_up_date);
                const guide = drafts.find((d) => d.job_application_id === job.id) ?? null;
                const questions = (guide?.content.prep_guide as Question[]) ?? [];
                return { job, date, days: date ? daysFromToday(date) : null, guide, questions, ready: readiness(questions, guide?.content.progress).percent };
            });
            // Soonest first, then the ones with no date, then dates that have passed.
            const order = (r: Round) => (r.days === null ? 1e6 : r.days < 0 ? 2e6 - r.days : r.days);
            setRounds(all.sort((a, b) => order(a) - order(b)));
        });
    }, []);

    const next = useMemo(() => rounds?.find((r) => r.days !== null && r.days >= 0) ?? rounds?.[0] ?? null, [rounds]);
    const rest = rounds?.filter((r) => r !== next) ?? [];

    if (!rounds) {
        return (
            <div className="space-y-10">
                <PageHead title="Interviews" subtitle=" " />
                <div className="h-[340px] animate-pulse rounded-[26px] bg-soft" />
            </div>
        );
    }

    if (!next) {
        return (
            <div className="space-y-10">
                <PageHead title="Interviews" subtitle="Every round you’re in, and how ready you are for it." />
                <EmptyState
                    icon={CalendarDays}
                    title="No interviews yet"
                    body="When someone replies, drag that job to Interview on your board and it shows up here with its date and practice questions."
                    action={
                        <Button variant="primary" href="/dashboard/applications">
                            Open your board
                        </Button>
                    }
                    className="rounded-[26px] bg-soft py-20"
                />
            </div>
        );
    }

    const practiceHref = (r: Round) => (r.guide ? `/dashboard/prep/${r.guide.id}` : `/dashboard/prep?job=${r.job.id}`);

    return (
        <div className="space-y-12">
            <PageHead title="Interviews" subtitle={`${rounds.length} ${rounds.length === 1 ? "company wants" : "companies want"} to talk to you.`} />

            <section className="grid overflow-hidden rounded-[26px] bg-night text-white lg:grid-cols-[minmax(0,1fr)_minmax(360px,30%)]">
                <div className="p-7 sm:p-11">
                    <div className="flex items-center gap-4">
                        <CompanyMark name={next.job.company} size={52} />
                        <div className="min-w-0">
                            <p className="truncate text-[17px] font-medium">{next.job.company}</p>
                            <p className="truncate text-base text-white/75">{next.job.title}</p>
                        </div>
                    </div>
                    <h2 className="mt-8 font-display text-[34px] font-medium leading-[40px] tracking-[-0.035em] sm:text-[46px] sm:leading-[52px]">
                        {next.date ? dayName(next.days!, next.date) : "No date yet"}
                    </h2>
                    <p className="mt-2 text-[17px] leading-[26px] text-white/75">{[next.job.follow_up_note || "Interview", next.job.is_remote ? "Remote" : jobPlace(next.job)].filter(Boolean).join(", ")}</p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Button variant="light" size="lg" iconRight={ArrowRight} href={practiceHref(next)}>
                            {next.guide ? "Keep practising" : "Get their likely questions"}
                        </Button>
                        <Button variant="outline-light" size="lg" href={`/dashboard/applications/${next.job.id}`}>
                            {next.date ? "Open the job" : "Set the date"}
                        </Button>
                    </div>
                </div>
                <div className="flex flex-col justify-center border-t border-white/12 p-7 sm:p-11 lg:border-l lg:border-t-0">
                    {next.guide ? (
                        <>
                            <p className="font-display text-[56px] font-medium leading-none tracking-[-0.04em] tabular-nums">{next.ready}%</p>
                            <p className="mt-2 text-base text-white/75">
                                ready, with {next.questions.length} likely {next.questions.length === 1 ? "question" : "questions"}
                            </p>
                            <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/15">
                                <div className="h-full rounded-full bg-brand-300" style={{ width: `${next.ready}%` }} />
                            </div>
                            <p className="mt-7 text-[15px] text-white/75">Up next</p>
                            <p className="mt-1 text-[17px] leading-[25px]">{(next.questions.find((_, i) => (next.guide!.content.progress as Record<string, string> | undefined)?.[i] !== "ready") ?? next.questions[0])?.question}</p>
                        </>
                    ) : (
                        <>
                            <p className="text-[17px] leading-[27px] text-white/90">Offerra reads the post and your CV, then writes the questions this team is likely to ask, with answers from your own work.</p>
                            {next.job.cv_match_score != null && <p className="mt-5 text-base text-white/75">Your CV covers {next.job.cv_match_score}% of what they asked for.</p>}
                        </>
                    )}
                </div>
            </section>

            {rest.length > 0 && (
                <section>
                    <h2 className="font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink">After that</h2>
                    <ul className="mt-4 divide-y divide-line border-y border-line">
                        {rest.map((r) => (
                            <li key={r.job.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:gap-6">
                                <Link href={`/dashboard/applications/${r.job.id}`} className="group flex min-w-0 flex-1 items-center gap-4 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-brand/15">
                                    {r.date ? <DateTile date={r.date} /> : <CompanyMark name={r.job.company} size={54} />}
                                    <span className="min-w-0">
                                        <span className="block truncate text-[17px] font-medium leading-6 text-ink group-hover:text-brand">{r.job.company}</span>
                                        <span className="block truncate text-base text-ink-3">{r.job.title}</span>
                                    </span>
                                </Link>
                                <p className="min-w-0 sm:w-[240px]">
                                    <span className="block truncate text-base text-ink">{r.job.follow_up_note || "Interview"}</span>
                                    <span className={cn("block text-[15px]", r.days !== null && r.days < 0 ? "text-danger" : "text-ink-3")}>{r.date ? dayName(r.days!, r.date) : "No date set"}</span>
                                </p>
                                <Button href={practiceHref(r)} className="sm:min-w-[170px]">
                                    {r.guide ? (r.ready ? `Practise, ${r.ready}% ready` : "Practise") : "Get the questions"}
                                </Button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <section className="grid gap-8 border-t border-line pt-9 sm:grid-cols-3 sm:gap-10">
                {[
                    ["The day before", "Say your three best stories out loud, once each. Stop at two minutes."],
                    ["Ten minutes before", "Camera at eye level, light in front of you, phone in another room."],
                    ["The same evening", "Send a short thank-you that mentions one thing you talked about."],
                ].map(([title, body]) => (
                    <div key={title}>
                        <h3 className="text-[17px] font-medium text-ink">{title}</h3>
                        <p className="mt-1 text-base leading-[25px] text-ink-3">{body}</p>
                    </div>
                ))}
            </section>
        </div>
    );
}
