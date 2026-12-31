"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Briefcase, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { CHROME_STORE_URL } from "@/app/lib/constants";
import { errorMessage } from "@/app/lib/errors";
import { cn } from "@/app/lib/utils";
import { jobPlace, nextStep, shortAgo } from "@/app/lib/jobs";
import { useJobStore, type JobApplication } from "@/app/store/jobStore";
import KanbanBoard from "@/components/dashboard/KanbanBoard";
import { JobForm, STAGES } from "@/components/dashboard/JobForm";
import { ConfirmDialog } from "@/components/dashboard/Modal";
import { Button, CompanyMark, EmptyState, PageHead, Segmented, StageChip, inputClass, stageLabel } from "@/components/dashboard/ui";

type Status = JobApplication["status"];
const SORTS = { recent: "Newest first", match: "Best match first", next: "Soonest reminder first", company: "Company, A to Z" } as const;
const VIEW_KEY = "offerra-jobs-view";

export default function JobsPage() {
    return (
        <Suspense>
            <Jobs />
        </Suspense>
    );
}

function Jobs() {
    const { jobs, hasLoaded, failed, fetchJobs, setSearch, setStatusFilter } = useJobStore();
    const router = useRouter();
    const params = useSearchParams();
    const [view, setView] = useState<"board" | "list">("board");
    const [query, setQuery] = useState("");
    const [stage, setStage] = useState<Status | "all">("all");
    const [sort, setSort] = useState<keyof typeof SORTS>("recent");
    const [form, setForm] = useState<{ open: boolean; job: JobApplication | null; status: Status }>({ open: false, job: null, status: "tracking" });
    const [removing, setRemoving] = useState<JobApplication | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        // Everything is loaded once and filtered here, so the board always shows the whole search.
        setSearch("");
        setStatusFilter("all");
        fetchJobs();
        try {
            if (localStorage.getItem(VIEW_KEY) === "list") setView("list");
        } catch {
            /* storage blocked: the board is fine */
        }
    }, [fetchJobs, setSearch, setStatusFilter]);

    useEffect(() => {
        const opened = params.get("view");
        if (opened) router.replace(`/dashboard/applications/${opened}`); // the old link to a job
        if (params.get("new") === "true") setForm({ open: true, job: null, status: "tracking" });
        const status = params.get("status") as Status | null;
        if (status && STAGES.includes(status)) setStage(status);
    }, [params, router]);

    const chooseView = (next: "board" | "list") => {
        setView(next);
        try {
            localStorage.setItem(VIEW_KEY, next);
        } catch {
            /* same */
        }
    };

    const matching = useMemo(() => {
        const q = query.trim().toLowerCase();
        const list = jobs.filter((j) => !q || `${j.title} ${j.company} ${j.location}`.toLowerCase().includes(q));
        const time = (d?: string | null) => (d ? new Date(d).getTime() : Infinity);
        if (sort === "match") list.sort((a, b) => (b.cv_match_score ?? -1) - (a.cv_match_score ?? -1));
        else if (sort === "company") list.sort((a, b) => a.company.localeCompare(b.company));
        else if (sort === "next") list.sort((a, b) => time(a.follow_up_date) - time(b.follow_up_date));
        else list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        return list;
    }, [jobs, query, sort]);

    const count = (s: Status) => jobs.filter((j) => j.status === s).length;
    const closed = count("rejected");
    const live = jobs.length - closed;
    const shown = stage === "all" ? matching : matching.filter((j) => j.status === stage);

    const closeForm = () => {
        setForm((f) => ({ ...f, open: false }));
        if (params.get("new")) router.replace("/dashboard/applications");
    };

    const remove = async () => {
        if (!removing) return;
        setBusy(true);
        try {
            await api.delete(`/jobs/${removing.id}`);
            toast.success(`${removing.title} at ${removing.company} is gone.`);
            setRemoving(null);
            fetchJobs();
        } catch (err) {
            toast.error(errorMessage(err, "Couldn’t delete that job."));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-8">
            <PageHead
                title="Jobs"
                subtitle={!hasLoaded ? " " : jobs.length === 0 ? "Every job you’re after, in one place." : `${live} on the go${count("interview") ? `, ${count("interview")} in interviews` : ""}${count("offer") ? `, ${count("offer")} ${count("offer") === 1 ? "offer" : "offers"}` : ""}.`}
                actions={
                    <>
                        <Segmented
                            value={view}
                            onChange={chooseView}
                            options={[
                                { value: "board", label: "Board" },
                                { value: "list", label: "List" },
                            ]}
                        />
                        <Button variant="primary" icon={Plus} onClick={() => setForm({ open: true, job: null, status: "tracking" })}>
                            Add job
                        </Button>
                    </>
                }
            />

            {failed && !hasLoaded ? (
                <EmptyState icon={Briefcase} title="Your jobs didn’t load" body="Nothing is lost. Check your connection and try again." action={<Button onClick={() => fetchJobs()}>Try again</Button>} className="py-24" />
            ) : hasLoaded && jobs.length === 0 ? (
                <div className="grid items-center gap-10 rounded-[26px] bg-soft px-6 py-12 sm:px-12 lg:grid-cols-[1fr_auto]">
                    <div>
                        <h2 className="font-display text-[26px] font-medium leading-8 tracking-[-0.025em] text-ink">Start with one job you like</h2>
                        <p className="mt-2 max-w-[520px] text-base leading-[25px] text-ink-3">Add the extension and save jobs from LinkedIn, Indeed, Greenhouse and other boards in one click. Or paste one in by hand.</p>
                        <div className="mt-6 flex flex-wrap gap-3">
                            <a href={CHROME_STORE_URL} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-[11px] bg-brand px-[18px] font-display text-[15px] font-medium text-white hover:bg-brand-deep">
                                Get the extension
                                <ArrowUpRight className="h-[18px] w-[18px]" />
                            </a>
                            <Button icon={Plus} onClick={() => setForm({ open: true, job: null, status: "tracking" })}>
                                Add one by hand
                            </Button>
                        </div>
                    </div>
                    <div aria-hidden className="hidden items-end gap-2.5 lg:flex">
                        {[56, 88, 120, 152].map((h, i) => (
                            <span key={h} style={{ height: h }} className={cn("w-14 rounded-2xl", i === 3 ? "bg-brand" : "bg-brand-100")} />
                        ))}
                    </div>
                </div>
            ) : (
                <>
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        <div className={cn("relative w-full", view === "list" ? "lg:w-[220px]" : "lg:w-[320px]")}>
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-4" />
                            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Company, role or place" aria-label="Filter jobs" className={cn(inputClass, "pl-11")} />
                        </div>
                        {view === "list" && (
                            <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                                {(["all", ...STAGES] as const).map((s) => {
                                    const n = s === "all" ? jobs.length : count(s);
                                    return (
                                        <button
                                            key={s}
                                            aria-pressed={stage === s}
                                            onClick={() => setStage(s)}
                                            className={cn("flex h-[42px] shrink-0 items-center gap-1.5 rounded-[11px] px-3 text-[15px] font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20", stage === s ? "bg-ink text-white" : "text-ink-2 hover:bg-soft")}
                                        >
                                            {s === "all" ? "All" : stageLabel[s]}
                                            <span className={cn("tabular-nums", stage === s ? "text-white/70" : "text-ink-4")}>{n}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                        <label className="lg:ml-auto">
                            <span className="sr-only">Sort jobs</span>
                            <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className="h-[46px] w-full rounded-xl border border-line-strong bg-white px-3 text-[15px] text-ink outline-none hover:border-brand-300 focus:border-brand focus:ring-4 focus:ring-brand/10 lg:w-auto">
                                {Object.entries(SORTS).map(([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {!hasLoaded ? (
                        <div className="grid animate-pulse gap-4 lg:grid-cols-4">
                            {[0, 1, 2, 3].map((i) => (
                                <div key={i} className="h-[460px] rounded-[22px] bg-soft" />
                            ))}
                        </div>
                    ) : view === "board" ? (
                        <>
                            <KanbanBoard
                                columns={stage === "rejected" ? ["rejected"] : ["tracking", "applied", "interview", "offer"]}
                                jobs={matching}
                                onEdit={(job) => setForm({ open: true, job, status: job.status })}
                                onDelete={setRemoving}
                                onAdd={(status) => setForm({ open: true, job: null, status })}
                            />
                            {(closed > 0 || stage === "rejected") && (
                                <button onClick={() => setStage(stage === "rejected" ? "all" : "rejected")} className="text-[15px] font-medium text-brand hover:text-brand-deep">
                                    {stage === "rejected" ? "Back to the board" : `See ${closed} that didn’t work out`}
                                </button>
                            )}
                        </>
                    ) : shown.length === 0 ? (
                        <EmptyState icon={Briefcase} title="Nothing matches" body="Try another word, or a different stage." className="py-20" />
                    ) : (
                        <ul className="divide-y divide-line border-y border-line">
                            {shown.map((job) => {
                                const step = nextStep(job);
                                return (
                                    <li key={job.id}>
                                        <Link href={`/dashboard/applications/${job.id}`} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-xl py-4 outline-none focus-visible:ring-4 focus-visible:ring-brand/15 lg:grid-cols-[auto_minmax(0,1.5fr)_minmax(0,1fr)_120px_64px_80px]">
                                            <CompanyMark name={job.company} size={42} />
                                            <span className="min-w-0">
                                                <span className="block truncate text-base font-medium leading-6 text-ink group-hover:text-brand">{job.title}</span>
                                                <span className="block truncate text-[15px] text-ink-3">{[job.company, jobPlace(job)].filter(Boolean).join(", ")}</span>
                                            </span>
                                            <span className={cn("hidden truncate text-[15px] lg:block", step.tone === "overdue" ? "font-medium text-danger" : step.tone === "due" ? "font-medium text-warn" : "text-ink-3")}>{step.label}</span>
                                            <span>
                                                <StageChip status={job.status} />
                                            </span>
                                            <span className="hidden text-right text-base font-medium tabular-nums text-ink lg:block">{job.cv_match_score != null ? `${job.cv_match_score}%` : ""}</span>
                                            <span className="hidden text-right text-[15px] text-ink-4 lg:block">{shortAgo(job.created_at)}</span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </>
            )}

            <JobForm
                open={form.open}
                job={form.job}
                status={form.status}
                onClose={closeForm}
                onSaved={(job, existing) => {
                    closeForm();
                    fetchJobs();
                    if (form.job) toast.success("Changes saved.");
                    else if (existing) toast.info("That job was already on your board.");
                    else toast.success("Job added.", { action: { label: "Open", onClick: () => router.push(`/dashboard/applications/${job.id}`) } });
                }}
            />
            <ConfirmDialog
                open={removing !== null}
                onClose={() => setRemoving(null)}
                onConfirm={remove}
                busy={busy}
                title="Delete this job?"
                body={removing ? `${removing.title} at ${removing.company} leaves your board for good. CVs and letters you made for it stay.` : ""}
            />
        </div>
    );
}
