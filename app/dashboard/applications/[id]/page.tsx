"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bell, Briefcase, Check, Loader2, Minus, MoreHorizontal, Pencil } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import type { TailoringSummary } from "@/app/lib/cv";
import { errorCode, errorMessage } from "@/app/lib/errors";
import { daysFromToday, jobPlace, parseDay } from "@/app/lib/jobs";
import { readiness, type Question } from "@/app/lib/practice";
import { RichText } from "@/app/lib/richText";
import { cn } from "@/app/lib/utils";
import { useJobStore, type JobApplication } from "@/app/store/jobStore";
import { JobForm } from "@/components/dashboard/JobForm";
import { ConfirmDialog } from "@/components/dashboard/Modal";
import { Button, CompanyMark, EmptyState, inputClass, stageLabel } from "@/components/dashboard/ui";
import { DescriptionBox, MIN_DESCRIPTION, hasDescription } from "@/components/dashboard/pickers";
import type { Draft } from "@/components/dashboard/Writer";

type Status = JobApplication["status"];
type Made = { tailorings: TailoringSummary[]; letters: Draft[]; guides: Draft[] };

export default function JobPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const fetchStats = useJobStore((s) => s.fetchStats);
    const [job, setJob] = useState<JobApplication | null>(null);
    const [missing, setMissing] = useState(false);
    const [made, setMade] = useState<Made | null>(null);
    const [editing, setEditing] = useState(false);
    const [removing, setRemoving] = useState(false);
    const [busy, setBusy] = useState(false);
    const [menu, setMenu] = useState(false);

    useEffect(() => {
        api.get<JobApplication>(`/jobs/${id}`)
            .then((res) => setJob(res.data))
            .catch(() => setMissing(true));
        const list = (path: string, params: object) => api.get(path, { params }).then((r) => r.data?.data ?? []).catch(() => []);
        Promise.all([list("/cv/tailorings", { job_id: id }), list("/drafts", { job_id: id })]).then(([tailorings, drafts]: [TailoringSummary[], Draft[]]) =>
            setMade({ tailorings, letters: drafts.filter((d) => d.kind === "cover_letter"), guides: drafts.filter((d) => d.kind === "interview_prep") })
        );
    }, [id]);

    const patch = useCallback(
        async (change: Partial<JobApplication>, done?: string) => {
            if (!job) return;
            const before = job;
            setJob({ ...job, ...change });
            try {
                await api.put(`/jobs/${job.id}`, change);
                if (change.status) fetchStats();
                if (done) toast.success(done);
            } catch (err) {
                setJob(before);
                toast.error(errorMessage(err, "That didn’t save. Try again."));
            }
        },
        [job, fetchStats]
    );

    if (missing) {
        return (
            <EmptyState
                icon={Briefcase}
                title="That job isn’t on your board"
                body="It may have been deleted."
                action={
                    <Button variant="primary" href="/dashboard/applications">
                        See your jobs
                    </Button>
                }
                className="py-24"
            />
        );
    }
    if (!job) {
        return (
            <div className="animate-pulse space-y-8 pt-10">
                <div className="h-14 w-2/3 rounded-2xl bg-soft" />
                <div className="h-28 rounded-[22px] bg-soft" />
                <div className="h-72 rounded-[22px] bg-soft" />
            </div>
        );
    }

    const facts = [job.company, jobPlace(job), job.type, job.salary].filter(Boolean);
    const remove = async () => {
        setBusy(true);
        try {
            await api.delete(`/jobs/${job.id}`);
            fetchStats();
            toast.success(`${job.title} at ${job.company} is gone.`);
            router.push("/dashboard/applications");
        } catch (err) {
            setBusy(false);
            toast.error(errorMessage(err, "Couldn’t delete that job."));
        }
    };

    return (
        <div className="space-y-12">
            <div className="space-y-6">
                <Link href="/dashboard/applications" className="inline-flex items-center gap-2 text-[15px] font-medium text-ink-3 hover:text-ink">
                    <ArrowLeft className="h-4 w-4" />
                    Jobs
                </Link>
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-center gap-4 sm:gap-5">
                        <CompanyMark name={job.company} size={60} />
                        <div className="min-w-0">
                            <h1 className="font-display text-[28px] font-medium leading-[34px] tracking-[-0.03em] text-ink sm:text-[36px] sm:leading-[42px]">{job.title}</h1>
                            <p className="mt-1 text-base text-ink-3">{facts.join(", ")}</p>
                        </div>
                    </div>
                    <div className="flex shrink-0 gap-3">
                        {job.job_url && (
                            <a href={job.job_url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-[11px] border border-line-strong px-[18px] font-display text-[15px] font-medium text-ink outline-none transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:ring-4 focus-visible:ring-brand/20">
                                Open the post
                                <ArrowUpRight className="h-[18px] w-[18px]" />
                            </a>
                        )}
                        <Button icon={Pencil} onClick={() => setEditing(true)}>
                            Edit
                        </Button>
                        <div className="relative">
                            <Button aria-label="More" aria-expanded={menu} onClick={() => setMenu((m) => !m)} className="w-11 px-0">
                                <MoreHorizontal className="h-5 w-5" />
                            </Button>
                            {menu && (
                                <>
                                    <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                                    <div className="absolute right-0 top-full z-20 mt-2 w-52 rounded-2xl border border-line-strong bg-white p-1.5">
                                        <button
                                            onClick={() => {
                                                setMenu(false);
                                                setRemoving(true);
                                            }}
                                            className="w-full rounded-lg px-3 py-2 text-left text-[15px] text-danger hover:bg-danger-bg"
                                        >
                                            Delete this job
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <Stages status={job.status} onChange={(status) => patch({ status }, status === "offer" ? "An offer. Well done!" : undefined)} />

            <GetReady job={job} made={made} onDescription={(description) => patch({ description }, "Saved with the job.")} />

            <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(340px,26%)] xl:gap-16">
                <section className="min-w-0">
                    <h2 className="font-display text-[21px] font-medium tracking-[-0.02em] text-ink">The post</h2>
                    {job.description ? (
                        <RichText content={job.description} className="mt-4 max-w-[860px] text-base leading-[27px] text-ink-2" />
                    ) : (
                        <p className="mt-3 text-base text-ink-3">No description saved yet. Paste it above and it stays here, even if the post is taken down.</p>
                    )}
                </section>
                <aside className="space-y-10">
                    <Reminder job={job} onSave={(change) => patch(change, change.follow_up_date ? "Reminder set." : "Reminder removed.")} />
                    <Match job={job} onChecked={(change) => setJob((j) => (j ? { ...j, ...change } : j))} />
                </aside>
            </div>

            <JobForm
                open={editing}
                job={job}
                onClose={() => setEditing(false)}
                onSaved={(saved) => {
                    setEditing(false);
                    setJob((j) => ({ ...j!, ...saved }));
                    fetchStats();
                    toast.success("Changes saved.");
                }}
            />
            <ConfirmDialog open={removing} onClose={() => setRemoving(false)} onConfirm={remove} busy={busy} title="Delete this job?" body={`${job.title} at ${job.company} leaves your board for good. CVs and letters you made for it stay.`} />
        </div>
    );
}

const PATH: Status[] = ["tracking", "applied", "interview", "offer"];

/** Four rising steps, from saved to signed. Click one to move the job there. */
function Stages({ status, onChange }: { status: Status; onChange: (s: Status) => void }) {
    const at = PATH.indexOf(status);
    const closed = status === "rejected";
    return (
        <div>
            <div role="radiogroup" aria-label="Stage" className="flex items-end gap-2 sm:gap-3">
                {PATH.map((s, i) => {
                    const past = !closed && i < at;
                    const here = i === at;
                    return (
                        <button
                            key={s}
                            role="radio"
                            aria-checked={here}
                            onClick={() => !here && onChange(s)}
                            style={{ height: 60 + i * 14 }}
                            className={cn(
                                "flex min-w-0 flex-1 items-start justify-between rounded-[16px] px-3 pt-3.5 text-left font-display text-[15px] font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/25 sm:rounded-[20px] sm:px-5 sm:pt-[17px] sm:text-[17px]",
                                here ? "bg-brand text-white" : past ? "bg-brand-100 text-brand-deep hover:bg-brand-200" : "bg-soft text-ink-3 hover:bg-brand-50 hover:text-ink"
                            )}
                        >
                            <span className="truncate">{stageLabel[s]}</span>
                            {(past || here) && <Check className="hidden h-5 w-5 shrink-0 sm:block" />}
                        </button>
                    );
                })}
            </div>
            <p className="mt-3.5 text-[15px] text-ink-3">
                {closed ? (
                    <>
                        This one didn’t work out.{" "}
                        <button onClick={() => onChange("applied")} className="font-medium text-brand hover:text-brand-deep">
                            Open it again
                        </button>
                    </>
                ) : (
                    <button onClick={() => onChange("rejected")} className="font-medium text-ink-3 hover:text-ink">
                        Didn’t get it? Close this one.
                    </button>
                )}
            </p>
        </div>
    );
}

function GetReady({ job, made, onDescription }: { job: JobApplication; made: Made | null; onDescription: (text: string) => Promise<void> }) {
    const [text, setText] = useState("");
    const [saving, setSaving] = useState(false);
    const described = hasDescription(job);
    const tailoring = made?.tailorings[0];
    const letter = made?.letters[0];
    const guide = made?.guides[0];
    const questions = (guide?.content.prep_guide as Question[]) ?? [];
    const ready = readiness(questions, guide?.content.progress).ready;

    const rows = [
        {
            title: "Your CV for this job",
            body: tailoring ? (tailoring.saved_profile_id ? "Tailored and saved as its own copy." : "Tailored, waiting for you to save it.") : "Rewrite the lines that matter for this post. You approve each one.",
            figure: tailoring ? `${tailoring.score_after}%` : null,
            figureNote: tailoring ? `match, was ${tailoring.score_before}%` : null,
            action: tailoring ? "Open it" : "Tailor my CV",
            href: tailoring ? `/dashboard/optimizer/${tailoring.id}` : `/dashboard/optimizer?job=${job.id}`,
            done: Boolean(tailoring),
        },
        {
            title: "Cover letter",
            body: letter ? "Written and ready to edit or send." : "A short one, built on your CV and what they asked for.",
            figure: null,
            figureNote: null,
            action: letter ? "Open it" : "Write it",
            href: letter ? `/dashboard/cover-letter/${letter.id}` : `/dashboard/cover-letter?job=${job.id}`,
            done: Boolean(letter),
        },
        {
            title: "Interview practice",
            body: guide ? "Say each answer out loud before the day." : "The questions this team is likely to ask you.",
            figure: guide ? `${ready}/${questions.length}` : null,
            figureNote: guide ? "ready" : null,
            action: guide ? "Practise" : "Get the questions",
            href: guide ? `/dashboard/prep/${guide.id}` : `/dashboard/prep?job=${job.id}`,
            done: Boolean(guide),
        },
    ];

    return (
        <section>
            <h2 className="font-display text-[24px] font-medium leading-[30px] tracking-[-0.025em] text-ink">Get ready for this one</h2>
            {!described ? (
                <div className="mt-5 rounded-[22px] bg-soft p-5 sm:p-8">
                    <p className="mb-4 text-base text-ink-2">Paste the job description first. Your CV, letter and practice questions all come from it.</p>
                    <DescriptionBox value={text} onChange={setText} rows={7} />
                    <Button
                        variant="primary"
                        loading={saving}
                        disabled={text.trim().length < MIN_DESCRIPTION}
                        onClick={async () => {
                            setSaving(true);
                            await onDescription(text.trim());
                            setSaving(false);
                        }}
                        className="mt-4"
                    >
                        Save the description
                    </Button>
                </div>
            ) : (
                <ul className="mt-5 divide-y divide-line border-y border-line">
                    {rows.map((row) => (
                        <li key={row.title} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:gap-6">
                            <span aria-hidden className={cn("hidden h-9 w-9 shrink-0 items-center justify-center rounded-full sm:flex", row.done ? "bg-ok-bg text-ok" : "bg-soft text-ink-4")}>
                                {row.done ? <Check className="h-[18px] w-[18px]" strokeWidth={2.4} /> : <span className="h-2 w-2 rounded-full bg-line-strong" />}
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="text-[17px] font-medium leading-6 text-ink">{row.title}</p>
                                <p className="text-base leading-6 text-ink-3">{row.body}</p>
                            </div>
                            {row.figure && (
                                <p className="flex items-baseline gap-2 sm:text-right">
                                    <span className="font-display text-[26px] font-medium tracking-[-0.03em] text-ink tabular-nums">{row.figure}</span>
                                    <span className="text-[15px] text-ink-3">{row.figureNote}</span>
                                </p>
                            )}
                            <Button variant={row.done ? "secondary" : "primary"} href={row.href} iconRight={ArrowRight} className={cn("sm:min-w-[176px]", !made && "pointer-events-none opacity-60")}>
                                {row.action}
                            </Button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function Reminder({ job, onSave }: { job: JobApplication; onSave: (change: Partial<JobApplication>) => void }) {
    const [open, setOpen] = useState(false);
    const [date, setDate] = useState(job.follow_up_date?.slice(0, 10) ?? "");
    const [note, setNote] = useState(job.follow_up_note ?? "");
    const day = parseDay(job.follow_up_date);
    const diff = day ? daysFromToday(day) : null;
    const when = diff === null ? "" : diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff < 0 ? `${-diff} ${diff === -1 ? "day" : "days"} ago` : day!.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

    const start = () => {
        setDate(job.follow_up_date?.slice(0, 10) ?? "");
        setNote(job.follow_up_note ?? "");
        setOpen(true);
    };

    return (
        <section>
            <h2 className="font-display text-[21px] font-medium tracking-[-0.02em] text-ink">Next date</h2>
            {open ? (
                <form
                    className="mt-4 space-y-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        onSave({ follow_up_date: date || null, follow_up_note: note.trim() || null });
                        setOpen(false);
                    }}
                >
                    <input type="date" required aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                    <input aria-label="What happens then" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Technical interview" className={inputClass} />
                    <div className="flex gap-2.5">
                        <Button type="submit" variant="primary">
                            Save
                        </Button>
                        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                    </div>
                </form>
            ) : day ? (
                <div className="mt-3">
                    <p className={cn("text-[17px] font-medium", diff! < 0 ? "text-danger" : diff! <= 2 ? "text-warn" : "text-ink")}>{when}</p>
                    <p className="text-base text-ink-3">{job.follow_up_note || "Follow up"}</p>
                    <div className="mt-2.5 flex gap-5 text-[15px] font-medium">
                        <button onClick={start} className="text-brand hover:text-brand-deep">
                            Change
                        </button>
                        <button onClick={() => onSave({ follow_up_date: null, follow_up_note: null })} className="text-ink-3 hover:text-ink">
                            {diff! <= 0 ? "Done" : "Remove"}
                        </button>
                    </div>
                </div>
            ) : (
                <div className="mt-3">
                    <p className="text-base leading-6 text-ink-3">An interview, or a nudge if they go quiet. Offerra reminds you on the day.</p>
                    <button onClick={start} className="mt-2.5 inline-flex items-center gap-2 text-[15px] font-medium text-brand hover:text-brand-deep">
                        <Bell className="h-4 w-4" />
                        Set a reminder
                    </button>
                </div>
            )}
        </section>
    );
}

function Match({ job, onChecked }: { job: JobApplication; onChecked: (change: Pick<JobApplication, "cv_match_score" | "cv_match_details">) => void }) {
    const [busy, setBusy] = useState(false);
    const router = useRouter();
    const details = job.cv_match_details;
    const check = async () => {
        setBusy(true);
        try {
            const { data } = await api.post("/cv/match-score", { job_id: job.id });
            onChecked({ cv_match_score: data.match_percentage, cv_match_details: { strengths: data.strengths, gaps: data.gaps, tip: data.tip } });
        } catch (err) {
            toast.error(errorMessage(err));
            if (errorCode(err) === "NO_CV") router.push("/dashboard/profile");
        } finally {
            setBusy(false);
        }
    };
    if (job.cv_match_score == null && !hasDescription(job)) return null;
    return (
        <section>
            <h2 className="font-display text-[21px] font-medium tracking-[-0.02em] text-ink">How your CV fits</h2>
            {job.cv_match_score == null ? (
                <div className="mt-3">
                    <p className="text-base leading-6 text-ink-3">See how much of this post your CV already covers.</p>
                    <Button onClick={check} loading={busy} className="mt-3.5">
                        {busy ? "Checking" : "Check my match"}
                    </Button>
                </div>
            ) : (
                <div className="mt-3">
                    <p className="flex items-baseline gap-2">
                        <span className="font-display text-[34px] font-medium leading-10 tracking-[-0.03em] text-ink tabular-nums">{job.cv_match_score}%</span>
                        <span className="text-base text-ink-3">match</span>
                    </p>
                    <ul className="mt-3 space-y-2">
                        {(details?.strengths ?? []).slice(0, 6).map((s) => (
                            <li key={s} className="flex gap-2.5 text-base leading-6 text-ink-2">
                                <Check className="mt-[3px] h-[18px] w-[18px] shrink-0 text-ok" strokeWidth={2.4} />
                                {s}
                            </li>
                        ))}
                        {(details?.gaps ?? []).slice(0, 6).map((g) => (
                            <li key={g} className="flex gap-2.5 text-base leading-6 text-ink-3">
                                <Minus className="mt-[3px] h-[18px] w-[18px] shrink-0 text-ink-4" />
                                {g}
                            </li>
                        ))}
                    </ul>
                    {details?.tip && <p className="mt-4 border-l-2 border-brand-200 pl-4 text-[15px] leading-[23px] text-ink-3">{details.tip}</p>}
                    <button onClick={check} disabled={busy} className="mt-4 inline-flex items-center gap-2 text-[15px] font-medium text-brand hover:text-brand-deep disabled:opacity-60">
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                        {busy ? "Checking" : "Check again"}
                    </button>
                </div>
            )}
        </section>
    );
}
