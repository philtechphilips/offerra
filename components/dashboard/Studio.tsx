"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Search, Upload } from "lucide-react";
import { cn } from "@/app/lib/utils";
import type { CvRecord } from "@/app/lib/cv";
import type { JobApplication } from "@/app/store/jobStore";
import { Button, CompanyMark, PageHead, Segmented, StageChip, inputClass } from "@/components/dashboard/ui";
import { CvPicker, DescriptionBox, hasDescription, plainDescription } from "@/components/dashboard/pickers";

/* Tailoring, letters, proposals and practice all start the same way: one job, one CV, go. The job gets
   the room, everything you decide about it sits in the column beside it, and together they fill the screen. */

export const studioHeading = "font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink";

export function Studio({ title, subtitle, job, children }: { title: string; subtitle: string; job: ReactNode; children: ReactNode }) {
    return (
        // 148px: the header, the space above every page, and the same 40px below as at the sides.
        <div className="flex flex-col gap-9 xl:-mb-6 xl:min-h-[calc(100dvh-148px)]">
            <PageHead title={title} subtitle={subtitle} />
            <div className="grid flex-1 gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(360px,27%)] xl:gap-0">
                {/* Taken out of the flow on wide screens, so a long list or post scrolls inside instead of stretching the page. */}
                <div className="relative xl:min-h-[520px]">
                    <div className="flex flex-col gap-4 xl:absolute xl:inset-0 xl:pr-10 2xl:pr-12">{job}</div>
                </div>
                <div className="@container flex flex-col gap-10 xl:border-l xl:border-line xl:pl-10 2xl:pl-12">{children}</div>
            </div>
        </div>
    );
}

export type JobSetup = {
    jobs: JobApplication[];
    loadingJobs: boolean;
    mode: "saved" | "paste";
    setMode: (mode: "saved" | "paste") => void;
    job: JobApplication | null;
    setJob: (job: JobApplication) => void;
    text: string;
    setText: (text: string) => void;
};

export function JobPane({ jobs, loadingJobs, mode, setMode, job, setJob, text, setText }: JobSetup) {
    const all = useMemo(() => (job && !jobs.some((j) => j.id === job.id) ? [job, ...jobs] : jobs), [job, jobs]);
    return (
        <>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
                <h2 className={studioHeading}>Which job is it for?</h2>
                <Segmented
                    value={mode}
                    onChange={(m) => {
                        setMode(m);
                        setText("");
                    }}
                    options={[
                        { value: "saved", label: "Saved job" },
                        { value: "paste", label: "Paste a post" },
                    ]}
                />
            </div>
            {mode === "paste" ? (
                <DescriptionBox fill value={text} onChange={setText} autoFocus={jobs.length > 0} />
            ) : (
                <div className="@container flex min-h-0 flex-1 flex-col">
                    <div className={cn("grid min-h-0 flex-1 gap-4 @4xl:grid-cols-[minmax(320px,400px)_minmax(0,1fr)] @4xl:grid-rows-1", job && "xl:grid-rows-2")}>
                        <JobList
                            jobs={all}
                            loading={loadingJobs}
                            value={job?.id ?? null}
                            onChange={(j) => {
                                setJob(j);
                                setText("");
                            }}
                        />
                        {job ? (
                            <JobPost key={job.id} job={job} text={text} setText={setText} />
                        ) : (
                            <div className="hidden items-center justify-center rounded-2xl bg-soft px-10 text-center text-base leading-6 text-ink-3 @4xl:flex">Choose a job and its post shows here.</div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}

function JobList({ jobs, loading, value, onChange }: { jobs: JobApplication[]; loading: boolean; value: string | null; onChange: (job: JobApplication) => void }) {
    const [query, setQuery] = useState("");
    const chosen = useRef<HTMLButtonElement>(null);
    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        return q ? jobs.filter((j) => `${j.title} ${j.company}`.toLowerCase().includes(q)) : jobs;
    }, [jobs, query]);

    // Arriving from a job, that job may be far down the list.
    useEffect(() => {
        chosen.current?.scrollIntoView({ block: "nearest" });
    }, [value, loading]);

    return (
        <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line-strong">
            {jobs.length > 6 && (
                <div className="relative shrink-0 border-b border-line p-2.5">
                    <Search aria-hidden className="pointer-events-none absolute left-6 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-4" />
                    <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your jobs" aria-label="Search your jobs" className={cn(inputClass, "h-11 border-transparent bg-soft pl-11")} />
                </div>
            )}
            <div role="radiogroup" aria-label="Your jobs" className="min-h-0 flex-1 overflow-y-auto p-2 max-xl:max-h-[340px]">
                {loading && [0, 1, 2, 3].map((i) => <div key={i} className="m-1 h-[60px] animate-pulse rounded-xl bg-soft" />)}
                {!loading && shown.length === 0 && <p className="px-4 py-10 text-center text-base text-ink-3">{jobs.length ? "No job matches that." : "You haven’t saved a job yet. Paste a post instead."}</p>}
                {!loading &&
                    shown.map((job) => {
                        const on = job.id === value;
                        return (
                            <button
                                key={job.id}
                                ref={on ? chosen : undefined}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                onClick={() => onChange(job)}
                                className={cn("flex w-full items-center gap-3.5 rounded-xl px-3 py-3 text-left outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/15", on ? "bg-brand-50" : "hover:bg-soft")}
                            >
                                <CompanyMark name={job.company} size={40} />
                                <span className="min-w-0 flex-1">
                                    <span className={cn("block truncate text-base font-medium leading-6", on ? "text-brand-deep" : "text-ink")}>{job.title}</span>
                                    <span className="block truncate text-[15px] leading-[22px] text-ink-3">{job.company}</span>
                                </span>
                                <StageChip status={job.status} />
                            </button>
                        );
                    })}
            </div>
        </div>
    );
}

/** The post itself, so you can read what you're answering. If it was never saved, this is where it goes. */
function JobPost({ job, text, setText }: { job: JobApplication; text: string; setText: (text: string) => void }) {
    if (!hasDescription(job)) {
        return (
            <div className="flex min-h-0 flex-col gap-3">
                <p className="shrink-0 rounded-2xl bg-warn-bg px-5 py-3.5 text-[15px] leading-[22px] text-warn">This job was saved without its post. Paste it once and it stays with the job.</p>
                <DescriptionBox fill value={text} onChange={setText} />
            </div>
        );
    }
    return (
        <article tabIndex={0} aria-label={`The post for ${job.title}`} className="min-h-0 overflow-y-auto rounded-2xl bg-soft px-6 py-6 outline-none focus-visible:ring-4 focus-visible:ring-brand/15 max-xl:max-h-[380px] sm:px-8 sm:py-7">
            <h3 className="font-display text-[24px] font-medium leading-[30px] tracking-[-0.025em] text-ink">{job.title}</h3>
            <p className="mt-1 text-base leading-6 text-ink-3">{[job.company, job.location].filter(Boolean).join(", ")}</p>
            <p className="mt-6 max-w-[760px] whitespace-pre-line break-words text-base leading-[27px] text-ink-2">{plainDescription(job.description)}</p>
        </article>
    );
}

export function CvField({ title, loading, cvs, value, onChange }: { title: string; loading: boolean; cvs: CvRecord[]; value: string | null; onChange: (id: string) => void }) {
    return (
        <section className="space-y-4">
            <h2 className={cn(studioHeading, "xl:flex xl:h-11 xl:items-center")}>{title}</h2>
            {loading ? (
                <div className="h-[68px] animate-pulse rounded-2xl bg-soft" />
            ) : cvs.length ? (
                <CvPicker cvs={cvs} value={value} onChange={onChange} />
            ) : (
                <div className="flex flex-col items-start gap-4 rounded-2xl bg-soft p-6">
                    <p className="text-base leading-6 text-ink-2">You need one CV in Offerra to start from. PDF or Word is fine.</p>
                    <Button variant="primary" icon={Upload} href="/dashboard/profile">
                        Upload your CV
                    </Button>
                </div>
            )}
        </section>
    );
}

/** What's still missing, in words, so a button that can't be pressed isn't a dead end. */
export function missingStep({ mode, job, hasCv, needsText }: { mode: "saved" | "paste"; job: JobApplication | null; hasCv: boolean; needsText: boolean }) {
    if (!hasCv) return "Add a CV to start.";
    if (mode === "saved" && !job) return "Choose a job to start.";
    if (needsText) return "Paste the job post to start.";
    return "";
}
