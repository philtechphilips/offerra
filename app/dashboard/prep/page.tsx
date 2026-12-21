"use client";

import React, { useState, useEffect, Suspense, useMemo, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
    Loader2,
    FileText,
    Copy,
    ChevronDown,
    Sparkles,
    Trash2,
    Mic,
    ListChecks,
    Lightbulb,
    Eye,
    ChevronsUpDown,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { useJobStore, type JobApplication } from "@/app/store/jobStore";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Button, Card, Chip, CompanyMark, EmptyState, FileOption, Segmented, StepCard } from "@/components/dashboard/ui";

const STORAGE_KEY = "offerra-interview-prep-v1";
const JD_SOFT_MIN = 120;
const JD_MAX = 20000;

interface PrepItem {
    category: string;
    question: string;
    suggested_answer: string;
    why_this_works: string;
}

interface PrepMeta {
    generated_at?: string;
    question_count?: number;
    credit_cost?: number;
}

interface PrepResult {
    prep_guide: PrepItem[];
    general_tips: string[];
    meta?: PrepMeta;
}

interface StoredSession {
    result: PrepResult;
    jobDescription: string;
    selectedCvId: string | null;
    linkedJobId: string | null;
}

function formatGeneratedAt(iso?: string) {
    if (!iso) return null;
    try {
        return new Date(iso).toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
        });
    } catch {
        return null;
    }
}

/** A colour for a question category, by what it says. */
function categoryTone(category: string): "blue" | "violet" | "amber" | "red" | "green" | "gray" {
    const c = category.toLowerCase();
    if (/tech|system|design|depth|coding|architecture/.test(c)) return "blue";
    if (/behav|conflict|failure|team|leader/.test(c)) return "violet";
    if (/curve/.test(c)) return "amber";
    if (/bar|pressure|stress/.test(c)) return "red";
    if (/resume|cv|experience/.test(c)) return "green";
    return "gray";
}

/** Split a labelled STAR answer into its parts; null when the answer isn't labelled. */
function parseStar(answer: string): { label: string; text: string }[] | null {
    const re = /(?:^|\n|\s)\**\s*(Situation|Task|Action|Result)s?\s*\**\s*[:\u2014\u2013-]\s*\**/gi;
    const marks: { label: string; start: number; end: number }[] = [];
    let m: RegExpExecArray | null;
    while ((m = re.exec(answer))) {
        const label = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase();
        marks.push({ label, start: m.index, end: m.index + m[0].length });
    }
    if (marks.length < 2) return null;
    const parts = marks.map((mark, i) => ({
        label: mark.label,
        text: answer.slice(mark.end, i + 1 < marks.length ? marks[i + 1].start : undefined).trim().replace(/\*\*/g, ""),
    }));
    const lead = answer.slice(0, marks[0].start).trim();
    if (lead) parts.unshift({ label: "", text: lead.replace(/\*\*/g, "") });
    return parts.filter((p) => p.text);
}

function Timer({ since }: { since: number }) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const t = setInterval(() => setNow(Date.now()), 500);
        return () => clearInterval(t);
    }, []);
    const s = Math.max(0, Math.floor((now - since) / 1000));
    return (
        <span className="font-mono text-sm font-medium tabular-nums text-ink">
            {String(Math.floor(s / 60)).padStart(2, "0")}:{String(s % 60).padStart(2, "0")}
        </span>
    );
}

function cvTitle(cv: any) {
    return cv?.filename || cv?.profile_name || "Untitled resume";
}

function PrepContent() {
    const searchParams = useSearchParams();
    const jobIdFromUrl = searchParams.get("job");
    const { jobs: storeJobs, fetchJobs } = useJobStore();

    const [cvs, setCvs] = useState<any[]>([]);
    const [cvsLoading, setCvsLoading] = useState(true);
    const [selectedCvId, setSelectedCvId] = useState<string | null>(null);
    const [jobDescription, setJobDescription] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [result, setResult] = useState<PrepResult | null>(null);
    const [openIndex, setOpenIndex] = useState<number | null>(0);
    const [allExpanded, setAllExpanded] = useState(false);
    const [jobOptions, setJobOptions] = useState<JobApplication[]>([]);
    const [linkedJobId, setLinkedJobId] = useState<string | null>(null);
    const [categoryFilter, setCategoryFilter] = useState<string>("all");
    const [confirmReplace, setConfirmReplace] = useState(false);
    const [practising, setPractising] = useState<{ idx: number; since: number } | null>(null);

    useEffect(() => {
        fetchJobs(true);
        const fetchCVs = async () => {
            try {
                const res = await api.get("/cv");
                const list = res.data.cvs || [];
                setCvs(list);
                setSelectedCvId((current) => current ?? (list.find((c: any) => c.is_active) ?? list[0])?.id ?? null);
            } catch {
                toast.error("Could not load your resumes.");
            } finally {
                setCvsLoading(false);
            }
        };
        fetchCVs();
    }, [fetchJobs]);

    useEffect(() => {
        const loadJobs = async () => {
            try {
                const res = await api.get("/jobs", { params: { page: 1, per_page: 40 } });
                setJobOptions(res.data?.data || []);
            } catch {
                /* optional */
            }
        };
        loadJobs();
    }, []);

    const mergedJobList = useMemo(() => {
        const byId = new Map<string, JobApplication>();
        jobOptions.forEach((j) => byId.set(j.id, j));
        storeJobs.forEach((j) => {
            if (!byId.has(j.id)) byId.set(j.id, j);
        });
        return Array.from(byId.values()).sort(
            (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
    }, [jobOptions, storeJobs]);

    useEffect(() => {
        if (typeof window === "undefined") return;
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw) as StoredSession;
            if (parsed?.result?.prep_guide?.length && parsed.jobDescription) {
                setResult(parsed.result);
                setJobDescription(parsed.jobDescription);
                if (parsed.selectedCvId) setSelectedCvId(parsed.selectedCvId);
                if (parsed.linkedJobId) setLinkedJobId(parsed.linkedJobId);
                setOpenIndex(0);
                setAllExpanded(false);
            }
        } catch {
            /* ignore corrupt storage */
        }
    }, []);

    useEffect(() => {
        if (!jobIdFromUrl || mergedJobList.length === 0) return;
        const job = mergedJobList.find((j) => j.id === jobIdFromUrl);
        if (job) {
            setLinkedJobId(job.id);
            if (job.description?.trim()) setJobDescription(job.description);
            else setJobDescription(`${job.title} at ${job.company}${job.location ? ` · ${job.location}` : ""}`);
        }
    }, [jobIdFromUrl, mergedJobList]);

    const persistSession = useCallback(
        (next: PrepResult | null, jd: string, cvId: string | null, jobId: string | null) => {
            if (typeof window === "undefined") return;
            if (!next?.prep_guide?.length) {
                localStorage.removeItem(STORAGE_KEY);
                return;
            }
            const payload: StoredSession = {
                result: next,
                jobDescription: jd,
                selectedCvId: cvId,
                linkedJobId: jobId,
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        },
        []
    );

    useEffect(() => {
        persistSession(result, jobDescription, selectedCvId, linkedJobId);
    }, [result, jobDescription, selectedCvId, linkedJobId, persistSession]);

    const categories = useMemo(() => {
        if (!result?.prep_guide) return ["all"];
        const set = new Set<string>();
        (result.prep_guide ?? []).forEach((p) => {
            if (p.category?.trim()) set.add(p.category.trim());
        });
        return ["all", ...Array.from(set).sort()];
    }, [result]);

    const filteredGuide = useMemo(() => {
        if (!result?.prep_guide) return [];
        const rows = (result.prep_guide ?? []).map((item, origIdx) => ({ item, origIdx }));
        if (categoryFilter === "all") return rows;
        return rows.filter(({ item }) => (item?.category ?? '').trim() === categoryFilter);
    }, [result, categoryFilter]);

    const jdLength = jobDescription.trim().length;
    const jdHint =
        jdLength < JD_SOFT_MIN
            ? "Add responsibilities, tech stack and team context for sharper questions."
            : "Good level of detail for tailored prep.";

    const runGenerate = async () => {
        if (!jobDescription.trim()) {
            toast.error("Add job context first (paste a posting or pick an application).");
            return;
        }
        setIsGenerating(true);
        const loadingId = toast.loading("Building a tough question lineup…");
        try {
            const res = await api.post("/cv/interview-prep", {
                job_description: jobDescription.trim(),
                cv_id: selectedCvId,
            });
            setResult(res.data);
            setAllExpanded(false);
            setOpenIndex(0);
            setCategoryFilter("all");
            setPractising(null);
            toast.success("Your playbook is ready. Rehearse out loud.", { id: loadingId });
        } catch (err: any) {
            const msg = err.response?.data?.error || "Could not generate prep. Try again.";
            toast.error(msg, { id: loadingId });
        } finally {
            setIsGenerating(false);
        }
    };

    const handleGenerateClick = () => {
        if (result?.prep_guide?.length) {
            setConfirmReplace(true);
            return;
        }
        void runGenerate();
    };

    const clearSession = () => {
        setResult(null);
        setOpenIndex(null);
        setAllExpanded(false);
        setPractising(null);
        if (typeof window !== "undefined") localStorage.removeItem(STORAGE_KEY);
        toast.success("Session cleared.");
    };

    const copyText = async (label: string, text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            toast.success(`${label} copied`);
        } catch {
            toast.error("Copy failed");
        }
    };

    const copyFullPlaybook = async () => {
        if (!result) return;
        const lines: string[] = [
            "# Interview practice playbook",
            "",
            "## Coaching tips",
            ...(result.general_tips || []).map((t, i) => `${i + 1}. ${t}`),
            "",
            "## Questions & answers",
        ];
        (result.prep_guide ?? []).forEach((item, idx) => {
            lines.push(`\n### ${idx + 1}. [${item?.category ?? ''}] ${item?.question ?? ''}\n`);
            lines.push(item?.suggested_answer ?? '');
            lines.push(`\n_Why this works:_ ${item?.why_this_works ?? ''}\n`);
        });
        await copyText("Full playbook", lines.join("\n"));
    };

    const isExpanded = (idx: number) => allExpanded || openIndex === idx;

    const toggleCard = (idx: number) => {
        if (allExpanded) {
            setAllExpanded(false);
            setOpenIndex(idx);
            return;
        }
        setOpenIndex(openIndex === idx ? null : idx);
    };

    const generatedLabel = formatGeneratedAt(result?.meta?.generated_at);
    const linkedJob = mergedJobList.find((j) => j.id === linkedJobId) ?? null;
    const questionCount = result?.prep_guide?.length ?? 0;

    return (
        <div className="w-full space-y-6 pb-12">
            {/* Hero */}
            <div className="space-y-3 rounded-2xl bg-ink px-8 py-7 text-white">
                <Chip tone="dark" icon={Mic} className="bg-white/12 px-2.5 py-[5px]">Practice studio</Chip>
                <h1 className="text-[30px] font-medium leading-9 tracking-[-0.02em]">Interview practice</h1>
                <p className="max-w-[640px] text-[15px] leading-[23px] text-white/72">
                    Role-specific questions — CV stress tests, trade-offs, curveballs and bar-raiser probes — with STAR answers drafted from your real experience.
                </p>
                {generatedLabel && (
                    <p className="text-[13px] text-white/50">
                        Last playbook: {generatedLabel}
                        {result?.meta?.question_count != null && ` · ${result.meta.question_count} questions`}
                    </p>
                )}
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,0.58fr)_minmax(0,1fr)]">
                {/* Left: inputs */}
                <div className="space-y-4 lg:sticky lg:top-6">
                    <StepCard n={1} title="Resume source" subtitle="We use it to ground every answer">
                        {cvsLoading ? (
                            <div className="h-[67px] animate-pulse rounded-xl bg-soft" />
                        ) : cvs.length === 0 ? (
                            <EmptyState
                                icon={FileText}
                                title="No resumes yet"
                                body="Upload a CV in Profile so answers come from your real experience."
                                action={<Button variant="primary" href="/dashboard/profile">Go to Profile</Button>}
                                className="py-5"
                            />
                        ) : (
                            <div role="radiogroup" aria-label="Resume" className="max-h-[230px] space-y-2.5 overflow-y-auto">
                                {cvs.map((cv) => (
                                    <FileOption
                                        key={cv.id}
                                        icon={FileText}
                                        selected={selectedCvId === cv.id}
                                        onClick={() => setSelectedCvId(cv.id)}
                                        title={cvTitle(cv)}
                                        meta={[cv.filename && cv.profile_name ? cv.profile_name : null, cv.is_active ? "Active" : null].filter(Boolean).join(" · ") || undefined}
                                    />
                                ))}
                            </div>
                        )}
                    </StepCard>

                    <StepCard n={2} title="Role & company" subtitle="Pick from your pipeline or paste a posting">
                        <div className="relative">
                            {linkedJob ? (
                                <CompanyMark name={linkedJob.company} size={24} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 rounded-md text-xs" />
                            ) : (
                                <ListChecks className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
                            )}
                            <select
                                aria-label="Application"
                                className="h-11 w-full appearance-none truncate rounded-[10px] border border-line bg-white pl-11 pr-10 text-sm font-medium text-ink outline-none transition-colors focus:border-brand focus:ring-4 focus:ring-brand/10"
                                value={linkedJobId || ""}
                                onChange={(e) => {
                                    const id = e.target.value || null;
                                    setLinkedJobId(id);
                                    if (!id) return;
                                    const job = mergedJobList.find((j) => j.id === id);
                                    if (job) {
                                        if (job.description?.trim()) setJobDescription(job.description);
                                        else
                                            setJobDescription(
                                                `${job.title} at ${job.company}${job.location ? ` · ${job.location}` : ""}`
                                            );
                                    }
                                }}
                            >
                                <option value="">Custom — paste below</option>
                                {mergedJobList.map((job) => (
                                    <option key={job.id} value={job.id}>
                                        {job.company} · {job.title}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
                        </div>
                        <div className="rounded-xl border border-line bg-soft transition-colors focus-within:border-brand focus-within:bg-white focus-within:ring-4 focus-within:ring-brand/10">
                            <textarea
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value.slice(0, JD_MAX))}
                                placeholder="Paste the full posting, or notes: stack, responsibilities, team size, who's on the panel…"
                                className="block h-[150px] w-full resize-y bg-transparent px-4 pt-4 text-sm leading-[22px] text-ink-2 outline-none placeholder:text-ink-4"
                            />
                            <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-2">
                                <span className={cn("text-xs", jdLength < JD_SOFT_MIN ? "text-warn" : "text-ok")}>{jdHint}</span>
                                <span className="shrink-0 font-mono text-xs text-ink-4">
                                    {jobDescription.length.toLocaleString()} / {JD_MAX.toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </StepCard>

                    <div className="flex gap-2.5">
                        <Button
                            variant="primary"
                            size="lg"
                            icon={Sparkles}
                            loading={isGenerating}
                            onClick={handleGenerateClick}
                            disabled={!jobDescription.trim() || jdLength < 20}
                            className="flex-1"
                        >
                            {isGenerating ? "Generating…" : result ? "Regenerate playbook" : "Generate playbook"}
                        </Button>
                        {result && (
                            <Button size="lg" icon={Trash2} onClick={clearSession} aria-label="Clear session" className="px-3.5">
                                <span className="hidden sm:inline">Clear</span>
                            </Button>
                        )}
                    </div>

                    {result && (result.general_tips?.length ?? 0) > 0 && (
                        <Card className="space-y-3 p-5">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-warn-bg text-warn">
                                    <Lightbulb className="h-3.5 w-3.5" />
                                </span>
                                <span className="text-sm font-semibold text-ink">Staying composed</span>
                            </div>
                            <ul className="space-y-2">
                                {(result.general_tips ?? []).map((tip, i) => (
                                    <li key={i} className="flex gap-2.5 text-[13px] leading-5 text-ink-2">
                                        <span className="mt-px font-mono text-xs text-ink-4">{String(i + 1).padStart(2, "0")}</span>
                                        <span>{tip}</span>
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    )}
                </div>

                {/* Right: the playbook */}
                <Card className="space-y-4 p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                            <h3 className="text-base font-semibold leading-[22px] tracking-[-0.01em] text-ink">Your playbook</h3>
                            <p className="mt-0.5 text-[13px] leading-[18px] text-ink-3">
                                {result
                                    ? `${questionCount} questions${linkedJob ? ` for ${linkedJob.company} · ${linkedJob.title}` : " for this role"}`
                                    : "Questions and answers show up here"}
                            </p>
                        </div>
                        {result && (
                            <div className="flex gap-2">
                                <Button
                                    size="sm"
                                    icon={ChevronsUpDown}
                                    onClick={() => {
                                        setAllExpanded((v) => !v);
                                        setOpenIndex(null);
                                    }}
                                    className="rounded-[10px]"
                                >
                                    {allExpanded ? "Collapse all" : "Expand all"}
                                </Button>
                                <Button size="sm" icon={Copy} onClick={() => void copyFullPlaybook()} className="rounded-[10px]">
                                    Copy all
                                </Button>
                            </div>
                        )}
                    </div>

                    {result && categories.length > 1 && (
                        <div className="-mx-1 overflow-x-auto px-1">
                            <Segmented
                                value={categoryFilter}
                                onChange={(cat) => {
                                    setCategoryFilter(cat);
                                    setAllExpanded(false);
                                    setOpenIndex(null);
                                }}
                                options={categories.map((cat) => ({ value: cat, label: cat === "all" ? "All" : cat }))}
                            />
                        </div>
                    )}

                    <div className="flex items-center gap-2.5 rounded-[10px] bg-soft px-3.5 py-2.5 text-[13px] leading-[18px] text-ink-2">
                        <ListChecks className="h-4 w-4 shrink-0 text-ink-3" />
                        <span>STAR = Situation · Task · Action · Result — say it in your own words, don&apos;t memorise it.</span>
                    </div>

                    {isGenerating && !result ? (
                        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-line-strong px-6 text-center">
                            <Loader2 className="h-6 w-6 animate-spin text-brand" />
                            <div className="mt-4 text-[15px] font-semibold text-ink">Building your question lineup</div>
                            <p className="mt-1.5 max-w-sm text-[13px] leading-5 text-ink-3">
                                Reading your CV and the role to write 16 to 20 hard questions with answers. This usually takes under a minute.
                            </p>
                        </div>
                    ) : result && filteredGuide.length > 0 ? (
                        <div className="space-y-3">
                            {filteredGuide.map(({ item, origIdx }) => {
                                const expanded = isExpanded(origIdx);
                                const star = parseStar(item.suggested_answer ?? "");
                                const hidden = practising?.idx === origIdx;
                                return (
                                    <div
                                        key={`${origIdx}-${(item.question ?? '').slice(0, 40)}`}
                                        className={cn(
                                            "overflow-hidden rounded-xl border bg-white transition-colors",
                                            expanded ? "border-brand" : "border-line hover:border-line-strong"
                                        )}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => toggleCard(origIdx)}
                                            aria-expanded={expanded}
                                            className="flex w-full items-start gap-2.5 px-[18px] py-4 text-left"
                                        >
                                            <span className={cn("mt-px w-6 shrink-0 font-mono text-[13px] leading-[22px]", expanded ? "text-brand" : "text-ink-4")}>
                                                {String(origIdx + 1).padStart(2, "0")}
                                            </span>
                                            <span className="min-w-0 flex-1 text-[15px] font-medium leading-[22px] text-ink">{item.question}</span>
                                            {item.category && (
                                                <Chip tone={categoryTone(item.category)} className="mt-px hidden sm:inline-flex">
                                                    {item.category}
                                                </Chip>
                                            )}
                                            <ChevronDown className={cn("mt-[3px] h-4 w-4 shrink-0 text-ink-3 transition-transform", expanded && "rotate-180")} />
                                        </button>

                                        {expanded && (
                                            <div className="space-y-3.5 px-[18px] pb-[18px] sm:pl-[52px]">
                                                {hidden ? (
                                                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-soft p-4">
                                                        <div>
                                                            <div className="text-sm font-medium text-ink">Answer out loud, then check the draft</div>
                                                            <div className="mt-0.5 text-[13px] text-ink-3">Aim for about two minutes.</div>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            <Timer since={practising!.since} />
                                                            <Button size="sm" variant="dark" icon={Eye} onClick={() => setPractising(null)} className="rounded-[10px]">
                                                                Show answer
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        {star ? (
                                                            <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-[86px_minmax(0,1fr)]">
                                                                {star.map((part, i) => (
                                                                    <React.Fragment key={i}>
                                                                        <dt className="text-sm font-semibold leading-[21px] text-ink">{part.label}</dt>
                                                                        <dd className="text-sm leading-[21px] text-ink-2">{part.text}</dd>
                                                                    </React.Fragment>
                                                                ))}
                                                            </dl>
                                                        ) : (
                                                            <p className="whitespace-pre-line text-sm leading-[21px] text-ink-2">{item.suggested_answer}</p>
                                                        )}
                                                        {item.why_this_works && (
                                                            <p className="rounded-[10px] bg-brand-50 px-3.5 py-2.5 text-[13px] leading-[19px] text-ink-2">
                                                                <span className="font-semibold text-brand-deep">Why this works: </span>
                                                                {item.why_this_works}
                                                            </p>
                                                        )}
                                                    </>
                                                )}
                                                <div className="flex flex-wrap gap-2.5">
                                                    {!hidden && (
                                                        <Button size="sm" variant="dark" icon={Mic} onClick={() => setPractising({ idx: origIdx, since: Date.now() })} className="h-[34px] rounded-[10px]">
                                                            Practise out loud
                                                        </Button>
                                                    )}
                                                    <Button size="sm" icon={Copy} onClick={() => void copyText("Answer", item.suggested_answer)} className="h-[34px] rounded-[10px]">
                                                        Copy answer
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-line-strong px-6 text-center">
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand">
                                <Mic className="h-5 w-5" />
                            </span>
                            <div className="mt-3.5 text-[15px] font-semibold text-ink">Your playbook shows up here</div>
                            <p className="mt-1.5 max-w-sm text-[13px] leading-5 text-ink-3">
                                You get 16 to 20 demanding questions, not softballs, with draft answers from your CV. Pick an application or paste a posting, then generate.
                            </p>
                        </div>
                    )}
                </Card>
            </div>

            <ConfirmModal
                isOpen={confirmReplace}
                onClose={() => setConfirmReplace(false)}
                onConfirm={() => {
                    setConfirmReplace(false);
                    void runGenerate();
                }}
                title="Replace current playbook?"
                description="Generating again replaces the questions and coaching tips on this page. Copy anything you want to keep first."
                confirmLabel="Regenerate"
                tone="primary"
                isLoading={isGenerating}
            />
        </div>
    );
}

export default function InterviewPrepPage() {
    return (
        <Suspense
            fallback={
                <div className="flex h-64 items-center justify-center">
                    <Loader2 className="h-7 w-7 animate-spin text-ink-4" />
                </div>
            }
        >
            <PrepContent />
        </Suspense>
    );
}
