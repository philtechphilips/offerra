"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { errorCode, errorMessage } from "@/app/lib/errors";
import { useCvs } from "@/app/lib/useCvs";
import { shortAgo } from "@/app/lib/jobs";
import { jobLabel, type Tailoring, type TailoringSummary } from "@/app/lib/cv";
import type { JobApplication } from "@/app/store/jobStore";
import { Button, CompanyMark, PageHead, Segmented } from "@/components/dashboard/ui";
import { CvPicker, DescriptionBox, JobPicker, MIN_DESCRIPTION, Working, hasDescription, useJobChoices } from "@/components/dashboard/pickers";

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
        return (
            <div className="mx-auto max-w-[720px] pt-6">
                <Working title={job && mode === "saved" ? `Tailoring your CV for ${job.company}` : "Tailoring your CV"} steps={TAILOR_STEPS} seconds={35} />
            </div>
        );
    }

    return (
        <div className="space-y-12">
            <PageHead title="Tailor your CV" subtitle="Pick a job. Offerra rewrites the lines that matter for it, using only what’s already in your CV. You approve every change." />

            <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
                <div className="space-y-9">
                    <section className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink">Which job is it for?</h2>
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
                        {mode === "saved" && (
                            <JobPicker
                                jobs={job && !jobs.some((j) => j.id === job.id) ? [job, ...jobs] : jobs}
                                loading={loadingJobs}
                                value={job?.id ?? null}
                                onChange={(j) => {
                                    setJob(j);
                                    setText("");
                                }}
                            />
                        )}
                        {mode === "saved" && job && needsText && (
                            <p className="rounded-2xl bg-warn-bg px-4 py-3 text-[15px] leading-[22px] text-warn">
                                This job was saved without its description. Paste it once and it stays with the job.
                            </p>
                        )}
                        {needsText && <DescriptionBox value={text} onChange={setText} autoFocus={mode === "paste" && jobs.length > 0} />}
                    </section>

                    <section className="space-y-4">
                        <h2 className="font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink">Start from which CV?</h2>
                        {loadingCvs ? (
                            <div className="h-[68px] animate-pulse rounded-2xl bg-soft" />
                        ) : choices.length ? (
                            <CvPicker cvs={choices} value={cvId ?? main?.id ?? null} onChange={setCvId} />
                        ) : (
                            <div className="flex flex-col items-start gap-4 rounded-2xl bg-soft p-6">
                                <p className="text-base text-ink-2">You need one CV in Offerra to start from. PDF or Word is fine.</p>
                                <Button variant="primary" icon={Upload} href="/dashboard/profile">
                                    Upload your CV
                                </Button>
                            </div>
                        )}
                    </section>

                    <Button variant="primary" size="lg" onClick={run} disabled={!ready} iconRight={ArrowRight} className="w-full sm:w-auto sm:min-w-[240px]">
                        Tailor my CV
                    </Button>
                </div>

                <aside className="space-y-6 border-t border-line pt-8 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
                    <h2 className="font-display text-[19px] font-medium tracking-[-0.015em] text-ink">How it stays honest</h2>
                    {[
                        ["Nothing is invented", "Every new line has to come from something already in your CV."],
                        ["You see before and after", "Each change sits next to the line it replaces, with the reason."],
                        ["Gaps are named, not hidden", "If the job wants something you haven’t shown, you’ll be told how to handle it."],
                        ["Your main CV never changes", "The result is saved as its own copy for that job."],
                    ].map(([title, body]) => (
                        <div key={title}>
                            <p className="text-base font-medium text-ink">{title}</p>
                            <p className="mt-0.5 text-[15px] leading-[23px] text-ink-3">{body}</p>
                        </div>
                    ))}
                </aside>
            </div>

            {history.length > 0 && (
                <section>
                    <h2 className="font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink">Tailored so far</h2>
                    <ul className="mt-4 divide-y divide-line border-y border-line">
                        {history.map((t) => (
                            <li key={t.id} className="group flex items-center gap-3">
                                <Link href={`/dashboard/optimizer/${t.id}`} className="flex min-w-0 flex-1 items-center gap-4 rounded-xl py-4 outline-none focus-visible:ring-4 focus-visible:ring-brand/15">
                                    <CompanyMark name={t.company ?? t.job_title ?? "Job"} size={40} />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-base font-medium text-ink group-hover:text-brand">{jobLabel(t) || "Pasted job post"}</span>
                                        <span className="block text-sm text-ink-3">
                                            {shortAgo(t.created_at) === "Today" ? "Today" : `${shortAgo(t.created_at)} ago`}
                                            {t.saved_profile_id ? ", saved to your CVs" : ", not saved yet"}
                                        </span>
                                    </span>
                                    <span className="flex items-baseline gap-2 tabular-nums">
                                        <span className="text-[15px] text-ink-4">{t.score_before}%</span>
                                        <ArrowRight className="h-4 w-4 self-center text-ink-4" />
                                        <span className="font-display text-[21px] font-medium text-ink">{t.score_after}%</span>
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
        </div>
    );
}
