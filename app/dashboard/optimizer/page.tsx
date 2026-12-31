"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Trash2 } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { errorCode, errorMessage } from "@/app/lib/errors";
import { useCvs } from "@/app/lib/useCvs";
import { jobLabel, type Tailoring, type TailoringSummary } from "@/app/lib/cv";
import type { JobApplication } from "@/app/store/jobStore";
import { CompanyMark } from "@/components/dashboard/ui";
import { MIN_DESCRIPTION, Working, hasDescription, useJobChoices } from "@/components/dashboard/pickers";
import { CvField, JobPane, Studio, missingStep, studioHeading } from "@/components/dashboard/Studio";
import { StartButton } from "@/components/dashboard/Writer";

const TAILOR_STEPS = ["Reading the job post", "Looking for proof in your CV", "Rewriting the lines that matter", "Checking every claim against your CV"];

export default function TailorPage() {
    const router = useRouter();
    const { masters, cvs, main, loading: loadingCvs } = useCvs();
    const { jobs, loading: loadingJobs } = useJobChoices();
    const [mode, setMode] = useState<"saved" | "paste">("saved");
    const [job, setJob] = useState<JobApplication | null>(null);
    const [cvId, setCvId] = useState<string | null>(null);
    const [text, setText] = useState("");
    const [working, setWorking] = useState(false);
    const [history, setHistory] = useState<TailoringSummary[]>([]);

    const choices = masters.length ? masters : cvs;

    useEffect(() => {
        api.get("/cv/tailorings")
            .then((res) => setHistory(res.data?.data ?? []))
            .catch(() => {});
    }, []);

    // ?job=<id> arrives from the board, the extension and emails; ?edit=<id> is the old link to a CV.
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const edit = params.get("edit");
        if (edit) router.replace(`/dashboard/cv/${edit}`);
        const id = params.get("job");
        if (id) {
            api.get(`/jobs/${id}`)
                .then((res) => setJob(res.data))
                .catch(() => {});
        }
    }, [router]);

    useEffect(() => {
        if (!loadingJobs && jobs.length === 0 && !job) setMode("paste");
    }, [loadingJobs, jobs.length, job]);

    const needsText = mode === "paste" || (job !== null && !hasDescription(job));
    const ready = choices.length > 0 && (mode === "paste" || job) && (!needsText || text.trim().length >= MIN_DESCRIPTION);

    const run = useCallback(async () => {
        setWorking(true);
        try {
            const res = await api.post<Tailoring>("/cv/tailor", {
                job_id: mode === "saved" ? job?.id : undefined,
                cv_id: cvId ?? main?.id,
                job_description: needsText ? text : undefined,
            });
            router.push(`/dashboard/optimizer/${res.data.id}`);
        } catch (err) {
            setWorking(false);
            toast.error(errorMessage(err));
            if (errorCode(err) === "NOT_ENOUGH_CREDITS") router.push("/dashboard/billing");
        }
    }, [mode, job, cvId, main, needsText, text, router]);

    const remove = async (id: string) => {
        const before = history;
        setHistory((h) => h.filter((t) => t.id !== id));
        try {
            await api.delete(`/cv/tailorings/${id}`);
        } catch (err) {
            setHistory(before);
            toast.error(errorMessage(err));
        }
    };

    if (working) {
        return <Working title={job && mode === "saved" ? `Tailoring your CV for ${job.company}` : "Tailoring your CV"} steps={TAILOR_STEPS} seconds={35} />;
    }

    return (
        <Studio
            title="Tailor your CV"
            subtitle="Pick a job. Offerra rewrites the lines that matter for it, using only what’s already in your CV. You approve every change."
            job={<JobPane jobs={jobs} loadingJobs={loadingJobs} mode={mode} setMode={setMode} job={job} setJob={setJob} text={text} setText={setText} />}
        >
            <CvField title="Start from which CV?" loading={loadingCvs} cvs={choices} value={cvId ?? main?.id ?? null} onChange={setCvId} />
            <StartButton label="Tailor my CV" ready={Boolean(ready)} missing={ready || loadingCvs ? "" : missingStep({ mode, job, hasCv: choices.length > 0, needsText })} onClick={run} />

            {history.length > 0 && (
                <section>
                    <h2 className={studioHeading}>Tailored so far</h2>
                    <ul className="mt-4 divide-y divide-line border-y border-line">
                        {history.map((t) => (
                            <li key={t.id} className="group flex items-center gap-1.5">
                                <Link href={`/dashboard/optimizer/${t.id}`} className="flex min-w-0 flex-1 items-center gap-3.5 rounded-xl py-3.5 outline-none focus-visible:ring-4 focus-visible:ring-brand/15">
                                    <CompanyMark name={t.company ?? t.job_title ?? "Job"} size={40} />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-base font-medium leading-6 text-ink group-hover:text-brand">{t.job_title || "Pasted job post"}</span>
                                        <span className="block truncate text-[15px] leading-[22px] text-ink-3">{[t.company, t.saved_profile_id ? "saved" : "not saved yet"].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase())}</span>
                                    </span>
                                    <span className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
                                        <span className="text-[15px] text-ink-4 @max-sm:hidden">{t.score_before}%</span>
                                        <ArrowRight aria-label="to" className="h-4 w-4 self-center text-ink-4 @max-sm:hidden" />
                                        <span className="font-display text-[19px] font-medium text-ink">{t.score_after}%</span>
                                    </span>
                                </Link>
                                <button onClick={() => remove(t.id)} aria-label={`Remove ${jobLabel(t) || "this one"}`} className="rounded-xl p-2.5 text-ink-4 outline-none hover:bg-danger-bg hover:text-danger focus-visible:ring-4 focus-visible:ring-brand/15">
                                    <Trash2 className="h-[18px] w-[18px]" />
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <section>
                <h2 className={studioHeading}>How it stays honest</h2>
                <dl className="mt-4 space-y-4">
                    {[
                        ["Nothing is invented", "Every new line has to come from something already in your CV."],
                        ["You see before and after", "Each change sits next to the line it replaces, with the reason."],
                        ["Gaps are named, not hidden", "If the job wants something you haven’t shown, you’ll be told how to handle it."],
                        ["Your main CV never changes", "The result is saved as its own copy for that job."],
                    ].map(([title, body]) => (
                        <div key={title}>
                            <dt className="text-base font-medium leading-6 text-ink">{title}</dt>
                            <dd className="text-[15px] leading-[23px] text-ink-3">{body}</dd>
                        </div>
                    ))}
                </dl>
            </section>
        </Studio>
    );
}
