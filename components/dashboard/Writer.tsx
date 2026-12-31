"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Copy, Download, FileText, RefreshCw, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { downloadLetterPdf } from "@/app/lib/cvExport";
import { errorCode, errorMessage } from "@/app/lib/errors";
import { shortAgo } from "@/app/lib/jobs";
import { useCvs } from "@/app/lib/useCvs";
import { cn } from "@/app/lib/utils";
import type { JobApplication } from "@/app/store/jobStore";
import { Button, EmptyState, PageHead, Segmented } from "@/components/dashboard/ui";
import { CvPicker, DescriptionBox, JobPicker, MIN_DESCRIPTION, Working, hasDescription, useJobChoices } from "@/components/dashboard/pickers";

/* Cover letters and proposals are the same tool with different words, so they share these two screens. */

export type Draft = {
    id: string;
    kind: string;
    title: string;
    job_application_id: string | null;
    job_description: string | null;
    content: Record<string, unknown>;
    created_at: string;
    updated_at: string;
};

export type WriterKind = {
    kind: "cover_letter" | "proposal";
    base: string;
    endpoint: string;
    /** Where the text and the note about it sit in the AI's answer. */
    field: string;
    noteField: string;
    title: string;
    subtitle: string;
    button: string;
    choiceKey: string;
    choiceLabel: string;
    choices: { value: string; label: string; hint: string }[];
    working: { title: string; steps: string[]; seconds: number };
    listTitle: string;
    fileSuffix: string;
    /** Where this browser kept these before they were saved to the account. */
    legacy: { key: string; field: string };
};

export const COVER_LETTER: WriterKind = {
    kind: "cover_letter",
    base: "/dashboard/cover-letter",
    endpoint: "/cv/cover-letter",
    field: "cover_letter",
    noteField: "strategic_approach",
    title: "Cover letters",
    subtitle: "A short letter for one job, built from your CV and their post. Edit every word before it goes anywhere.",
    button: "Write my letter",
    choiceKey: "tone",
    choiceLabel: "How should it sound?",
    choices: [
        { value: "professional", label: "Professional", hint: "Confident and warm. Right for most jobs." },
        { value: "conversational", label: "Relaxed", hint: "Short sentences, friendly. Good for start-ups." },
        { value: "executive", label: "To the point", hint: "Outcomes first, few words. Good for senior roles." },
    ],
    working: { title: "Writing your letter", steps: ["Reading what they need", "Picking your best proof", "Writing it in your voice"], seconds: 20 },
    listTitle: "Your letters",
    fileSuffix: "Cover_letter",
    legacy: { key: "offerra-cover-letters-v1", field: "letter" },
};

export const PROPOSAL: WriterKind = {
    kind: "proposal",
    base: "/dashboard/proposals",
    endpoint: "/cv/proposal",
    field: "proposal",
    noteField: "strategy_used",
    title: "Proposals",
    subtitle: "For the jobs you go and ask for: an Upwork bid, a referral request or a note to the hiring manager.",
    button: "Write my message",
    choiceKey: "channel",
    choiceLabel: "Where is it going?",
    choices: [
        { value: "upwork", label: "Upwork", hint: "Opens on the client’s problem, then your proof. Under 200 words." },
        { value: "referral", label: "Someone I know", hint: "A friendly ask that’s easy to say yes to." },
        { value: "outreach", label: "Hiring manager", hint: "A short note that earns a call." },
    ],
    working: { title: "Writing your message", steps: ["Reading what they need", "Picking your best proof", "Keeping it short"], seconds: 18 },
    listTitle: "Your messages",
    fileSuffix: "Proposal",
    legacy: { key: "offerra-proposals-v1", field: "proposal" },
};

type Legacy = { id: string; createdAt: string; label: string } & Record<string, string>;

function readLegacy(kind: WriterKind): Legacy[] {
    try {
        const list = JSON.parse(localStorage.getItem(kind.legacy.key) || "[]");
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
}

/** Choosing the job, the CV and the tone. Shared with the practice page through `children`. */
export function useWriterSetup() {
    const { masters, cvs, main, loading: loadingCvs } = useCvs();
    const { jobs, loading: loadingJobs } = useJobChoices();
    const [mode, setMode] = useState<"saved" | "paste">("saved");
    const [job, setJob] = useState<JobApplication | null>(null);
    const [cvId, setCvId] = useState<string | null>(null);
    const [text, setText] = useState("");

    useEffect(() => {
        const id = new URLSearchParams(window.location.search).get("job");
        if (!id) return;
        api.get(`/jobs/${id}`)
            .then((res) => setJob(res.data))
            .catch(() => {});
    }, []);

    useEffect(() => {
        if (!loadingJobs && jobs.length === 0 && !job) setMode("paste");
    }, [loadingJobs, jobs.length, job]);

    // A CV already tailored to the chosen job is the better one to write from.
    const fitted = cvs.find((c) => c.is_tailored && job && c.job?.id === job.id) ?? null;
    const options = fitted ? [fitted, ...masters] : masters.length ? masters : cvs;
    const chosen = cvId && options.some((c) => c.id === cvId) ? cvId : ((mode === "saved" ? fitted?.id : null) ?? main?.id ?? null);
    const needsText = mode === "paste" || (job !== null && !hasDescription(job));
    const ready = options.length > 0 && (mode === "paste" || job !== null) && (!needsText || text.trim().length >= MIN_DESCRIPTION);

    return {
        jobs, loadingJobs, loadingCvs, options, chosen, mode, setMode, job, setJob, setCvId, text, setText, needsText, ready,
        payload: { job_id: mode === "saved" ? job?.id : undefined, cv_id: chosen ?? undefined, job_description: needsText ? text : undefined },
    };
}

export function SetupFields({ setup }: { setup: ReturnType<typeof useWriterSetup> }) {
    const { jobs, loadingJobs, loadingCvs, options, chosen, mode, setMode, job, setJob, setCvId, text, setText, needsText } = setup;
    const heading = "font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink";
    return (
        <>
            <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className={heading}>Which job is it for?</h2>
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
                {mode === "saved" && job && needsText && <p className="rounded-2xl bg-warn-bg px-4 py-3 text-[15px] leading-[22px] text-warn">This job was saved without its description. Paste it here so there’s something to work from.</p>}
                {needsText && <DescriptionBox value={text} onChange={setText} rows={8} />}
            </section>

            <section className="space-y-4">
                <h2 className={heading}>Work from which CV?</h2>
                {loadingCvs ? (
                    <div className="h-[68px] animate-pulse rounded-2xl bg-soft" />
                ) : options.length ? (
                    <CvPicker cvs={options} value={chosen} onChange={setCvId} />
                ) : (
                    <div className="flex flex-col items-start gap-4 rounded-2xl bg-soft p-6">
                        <p className="text-base text-ink-2">You need one CV in Offerra to work from. PDF or Word is fine.</p>
                        <Button variant="primary" icon={Upload} href="/dashboard/profile">
                            Upload your CV
                        </Button>
                    </div>
                )}
            </section>
        </>
    );
}

/** Things already made with a tool, newest first. */
export function DraftList({ title, base, drafts, onRemove, note }: { title: string; base: string; drafts: Draft[]; onRemove: (id: string) => void; note?: (d: Draft) => string }) {
    if (!drafts.length) return null;
    return (
        <section>
            <h2 className="font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink">{title}</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
                {drafts.map((d) => {
                    const ago = shortAgo(d.created_at);
                    return (
                        <li key={d.id} className="flex items-center gap-2">
                            <Link href={`${base}/${d.id}`} className="group flex min-w-0 flex-1 items-center justify-between gap-5 rounded-xl py-4 outline-none focus-visible:ring-4 focus-visible:ring-brand/15">
                                <span className="min-w-0">
                                    <span className="block truncate text-base font-medium leading-6 text-ink group-hover:text-brand">{d.title}</span>
                                    <span className="block truncate text-[15px] text-ink-3">{[note?.(d), ago === "Today" ? "today" : `${ago} ago`].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase())}</span>
                                </span>
                                <ArrowRight className="h-[18px] w-[18px] shrink-0 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
                            </Link>
                            <button onClick={() => onRemove(d.id)} aria-label={`Delete ${d.title}`} className="rounded-xl p-2.5 text-ink-4 outline-none hover:bg-danger-bg hover:text-danger focus-visible:ring-4 focus-visible:ring-brand/15">
                                <Trash2 className="h-[18px] w-[18px]" />
                            </button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

export function useDrafts(kind: string) {
    const [drafts, setDrafts] = useState<Draft[]>([]);
    useEffect(() => {
        api.get("/drafts", { params: { kind } })
            .then((res) => setDrafts(res.data?.data ?? []))
            .catch(() => {});
    }, [kind]);
    const remove = async (id: string) => {
        const before = drafts;
        setDrafts((d) => d.filter((x) => x.id !== id));
        try {
            await api.delete(`/drafts/${id}`);
        } catch (err) {
            setDrafts(before);
            toast.error(errorMessage(err));
        }
    };
    return { drafts, remove };
}

export function WriterStart({ writer }: { writer: WriterKind }) {
    const router = useRouter();
    const setup = useWriterSetup();
    const { drafts, remove } = useDrafts(writer.kind);
    const [choice, setChoice] = useState(writer.choices[0].value);
    const [busy, setBusy] = useState(false);
    const [legacy, setLegacy] = useState<Legacy[]>([]);

    useEffect(() => setLegacy(readLegacy(writer)), [writer]);

    const run = async () => {
        setBusy(true);
        try {
            const res = await api.post(writer.endpoint, { ...setup.payload, [writer.choiceKey]: choice });
            router.push(`${writer.base}/${res.data.draft_id}`);
        } catch (err) {
            setBusy(false);
            toast.error(errorMessage(err));
            if (errorCode(err) === "NOT_ENOUGH_CREDITS") router.push("/dashboard/billing");
        }
    };

    if (busy) {
        return (
            <div className="mx-auto max-w-[720px] pt-6">
                <Working {...writer.working} />
            </div>
        );
    }

    return (
        <div className="space-y-12">
            <PageHead title={writer.title} subtitle={writer.subtitle} />
            <div className="max-w-[760px] space-y-9">
                <SetupFields setup={setup} />
                <section className="space-y-4">
                    <h2 className="font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink">{writer.choiceLabel}</h2>
                    <div role="radiogroup" className="grid gap-3 sm:grid-cols-3">
                        {writer.choices.map((c) => (
                            <button
                                key={c.value}
                                role="radio"
                                aria-checked={choice === c.value}
                                onClick={() => setChoice(c.value)}
                                className={cn("flex flex-col rounded-2xl border p-4 text-left outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/15", choice === c.value ? "border-brand bg-brand-50" : "border-line-strong hover:border-brand-300")}
                            >
                                <span className="flex items-center justify-between text-base font-medium text-ink">
                                    {c.label}
                                    {choice === c.value && <Check className="h-[18px] w-[18px] text-brand" />}
                                </span>
                                <span className="mt-1 block text-[15px] leading-[22px] text-ink-3">{c.hint}</span>
                            </button>
                        ))}
                    </div>
                </section>
                <Button variant="primary" size="lg" disabled={!setup.ready} onClick={run} iconRight={ArrowRight} className="w-full sm:w-auto sm:min-w-[240px]">
                    {writer.button}
                </Button>
            </div>

            <DraftList title={writer.listTitle} base={writer.base} drafts={drafts} onRemove={remove} note={(d) => writer.choices.find((c) => c.value === d.content[writer.choiceKey])?.label ?? ""} />

            {legacy.length > 0 && (
                <section>
                    <h2 className="font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink">From before, in this browser only</h2>
                    <ul className="mt-4 divide-y divide-line border-y border-line">
                        {legacy.map((item) => (
                            <li key={item.id} className="flex items-center justify-between gap-4 py-3.5">
                                <span className="min-w-0 truncate text-base text-ink">{item.label}</span>
                                <Button
                                    size="sm"
                                    icon={Copy}
                                    onClick={() => {
                                        navigator.clipboard.writeText(item[writer.legacy.field] ?? "");
                                        toast.success("Copied.");
                                    }}
                                >
                                    Copy text
                                </Button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}

export function DraftEditor({ writer, id }: { writer: WriterKind; id: string }) {
    const router = useRouter();
    const [draft, setDraft] = useState<Draft | null>(null);
    const [missing, setMissing] = useState(false);
    const [text, setText] = useState("");
    const [state, setState] = useState<"saved" | "saving" | "failed">("saved");
    const [copied, setCopied] = useState(false);
    const [busy, setBusy] = useState(false);
    const box = useRef<HTMLTextAreaElement>(null);
    const loaded = useRef("");

    useEffect(() => {
        api.get<Draft>(`/drafts/${id}`)
            .then((res) => {
                const body = String(res.data.content?.[writer.field] ?? "");
                loaded.current = body;
                setText(body);
                setDraft(res.data);
            })
            .catch(() => setMissing(true));
    }, [id, writer.field]);

    useLayoutEffect(() => {
        const fit = () => {
            const el = box.current;
            if (!el) return;
            el.style.height = "auto";
            el.style.height = `${el.scrollHeight}px`;
        };
        fit();
        document.fonts?.ready.then(fit); // the letter's own font changes its height
    }, [text, draft]);

    useEffect(() => {
        if (!draft || text === loaded.current) return;
        setState("saving");
        const timer = setTimeout(() => {
            api.put(`/drafts/${id}`, { content: { [writer.field]: text } })
                .then(() => {
                    loaded.current = text;
                    setState("saved");
                })
                .catch(() => setState("failed"));
        }, 800);
        return () => clearTimeout(timer);
    }, [text, draft, id, writer.field]);

    if (missing) {
        return <EmptyState icon={FileText} title="That one isn’t here" body="It may have been deleted." action={<Button variant="primary" href={writer.base}>Write another</Button>} className="py-24" />;
    }
    if (!draft) return <div className="mx-auto h-[640px] max-w-[760px] animate-pulse rounded-[26px] bg-soft" />;

    const current = String(draft.content[writer.choiceKey] ?? writer.choices[0].value);
    const note = String(draft.content[writer.noteField] ?? "");
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;

    const rewrite = async (choice: string) => {
        setBusy(true);
        try {
            const res = await api.post(writer.endpoint, { job_id: draft.job_application_id ?? undefined, job_description: draft.job_description ?? undefined, [writer.choiceKey]: choice });
            router.push(`${writer.base}/${res.data.draft_id}`);
        } catch (err) {
            toast.error(errorMessage(err));
            setBusy(false);
        }
    };

    if (busy) {
        return (
            <div className="mx-auto max-w-[720px] pt-6">
                <Working {...writer.working} title="Writing another version" />
            </div>
        );
    }

    return (
        <div className="space-y-7">
            <Link href={draft.job_application_id ? `/dashboard/applications/${draft.job_application_id}` : writer.base} className="inline-flex items-center gap-2 text-[15px] font-medium text-ink-3 hover:text-ink">
                <ArrowLeft className="h-4 w-4" />
                {draft.job_application_id ? "Back to the job" : writer.listTitle}
            </Link>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="min-w-0">
                    <h1 className="font-display text-[30px] font-medium leading-[36px] tracking-[-0.03em] text-ink sm:text-[34px] sm:leading-[40px]">{draft.title}</h1>
                    <p role="status" className={cn("mt-1.5 text-[15px]", state === "failed" ? "text-danger" : "text-ink-3")}>
                        {words} words. {state === "saving" ? "Saving…" : state === "failed" ? "Not saved. Check your connection." : "Saved."}
                    </p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Button
                        icon={copied ? Check : Copy}
                        onClick={() => {
                            navigator.clipboard.writeText(text).then(() => {
                                setCopied(true);
                                setTimeout(() => setCopied(false), 1800);
                            });
                        }}
                    >
                        {copied ? "Copied" : "Copy"}
                    </Button>
                    <Button variant="primary" icon={Download} onClick={() => downloadLetterPdf(text, `${writer.fileSuffix}_${draft.title.replace(/[^\w]+/g, "_").slice(0, 50)}`).catch(() => toast.error("The PDF didn’t come together. Try again."))}>
                        Download PDF
                    </Button>
                </div>
            </div>

            <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-14">
                <div className="rounded-[22px] border border-line-strong px-6 py-8 transition-colors focus-within:border-brand-300 sm:px-14 sm:py-14">
                    <textarea
                        ref={box}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        spellCheck
                        aria-label="The text"
                        className="block min-h-[420px] w-full resize-none overflow-hidden bg-transparent text-[17px] leading-[29px] text-ink outline-none"
                        style={{ fontFamily: "var(--font-cv-serif)" }}
                    />
                </div>
                <aside className="space-y-8 lg:sticky lg:top-8">
                    {note && (
                        <div>
                            <h2 className="font-display text-[18px] font-medium tracking-[-0.015em] text-ink">Why it’s written this way</h2>
                            <p className="mt-1.5 text-[15px] leading-[23px] text-ink-3">{note}</p>
                        </div>
                    )}
                    <div>
                        <h2 className="font-display text-[18px] font-medium tracking-[-0.015em] text-ink">Try another version</h2>
                        <p className="mt-1.5 text-[15px] leading-[23px] text-ink-3">This one stays in your list.</p>
                        <div className="mt-3.5 flex flex-col gap-2">
                            {writer.choices.map((c) => (
                                <Button key={c.value} icon={RefreshCw} onClick={() => rewrite(c.value)} className="justify-start">
                                    {c.value === current ? `${c.label}, reworded` : c.label}
                                </Button>
                            ))}
                        </div>
                    </div>
                    {draft.job_application_id && writer.kind === "cover_letter" && (
                        <div>
                            <h2 className="font-display text-[18px] font-medium tracking-[-0.015em] text-ink">Next for this job</h2>
                            <Link href={`/dashboard/prep?job=${draft.job_application_id}`} className="mt-2 inline-flex items-center gap-1.5 text-[15px] font-medium text-brand hover:text-brand-deep">
                                Practise the interview
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                        </div>
                    )}
                </aside>
            </div>
        </div>
    );
}
