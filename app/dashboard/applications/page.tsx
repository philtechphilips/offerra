"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
    Search,
    Plus,
    MoreVertical,
    ExternalLink,
    MapPin,
    Loader2,
    X,
    Pencil,
    Trash2,
    FileText,
    Banknote,
    Bell,
    ChevronDown,
    Briefcase,
    Check,
} from "lucide-react";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { toast } from "sonner";
import { useJobStore, type JobApplication } from "@/app/store/jobStore";
import KanbanBoard from "@/components/dashboard/KanbanBoard";
import { RichText } from "@/app/lib/richText";
import { nextStep } from "@/app/lib/jobs";
import {
    Button,
    Chip,
    CompanyMark,
    EmptyState,
    PageHead,
    Segmented,
    StageChip,
    inputClass,
    stageLabel,
} from "@/components/dashboard/ui";

const STAGES: JobApplication["status"][] = ["tracking", "applied", "interview", "offer", "rejected"];

const emptyForm = {
    title: "",
    company: "",
    location: "",
    url: "",
    salary: "",
    type: "Full-time",
    is_remote: false,
    status: "applied" as JobApplication["status"],
    follow_up_date: "",
    follow_up_note: "",
};

type SortKey = "recent" | "match" | "company";
const sortLabels: Record<SortKey, string> = { recent: "Most recent", match: "Best match", company: "Company A–Z" };

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
    return (
        <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-ink-2">
                {label}
                {required && <span className="text-danger"> *</span>}
            </span>
            {children}
        </label>
    );
}

export default function ApplicationsPage() {
    const { jobs, meta, stats, isLoading, isLoadingMore, search, statusFilter, fetchJobs, loadMore, setSearch, setStatusFilter } =
        useJobStore();

    const [viewMode, setViewMode] = useState<"list" | "board">("board");
    const [sort, setSort] = useState<SortKey>("recent");
    const [sortOpen, setSortOpen] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [editingJob, setEditingJob] = useState<JobApplication | null>(null);
    const [formData, setFormData] = useState({ ...emptyForm });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showFollowUpFields, setShowFollowUpFields] = useState(false);

    const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
    const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

    const [deletingJob, setDeletingJob] = useState<JobApplication | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [viewingJob, setViewingJob] = useState<JobApplication | null>(null);

    const observerTarget = useRef<HTMLDivElement>(null);
    const searchParams = useSearchParams();
    const router = useRouter();
    const handledViewIdRef = useRef<string | null>(null);
    const handledNewRef = useRef(false);

    useEffect(() => {
        const status = searchParams.get("status");
        if (status) setStatusFilter(status);
    }, [searchParams, setStatusFilter]);

    useEffect(() => {
        if (searchParams.get("new") === "true" && !handledNewRef.current) {
            handledNewRef.current = true;
            setFormData({ ...emptyForm });
            setEditingJob(null);
            setShowModal(true);
        }
    }, [searchParams]);

    useEffect(() => {
        const viewId = searchParams.get("view");
        if (!viewId || handledViewIdRef.current === viewId) return;
        handledViewIdRef.current = viewId;

        const local = jobs.find((j) => String(j.id) === String(viewId));
        if (local) {
            setViewingJob(local);
            return;
        }

        let cancelled = false;
        (async () => {
            try {
                const res = await api.get<JobApplication>(`/jobs/${viewId}`);
                if (!cancelled) setViewingJob(res.data);
            } catch (err: any) {
                if (!cancelled) {
                    toast.error(err.response?.data?.message || "Could not load that application.");
                    router.replace("/dashboard/applications");
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [searchParams, jobs, router]);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchJobs();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [search, statusFilter, fetchJobs]);

    useEffect(() => {
        const el = observerTarget.current;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && meta?.has_more && !isLoadingMore) loadMore();
            },
            { rootMargin: "200px", threshold: 0.1 }
        );
        if (el) observer.observe(el);
        return () => {
            if (el) observer.unobserve(el);
        };
    }, [meta?.has_more, isLoadingMore, loadMore]);

    const sortedJobs = useMemo(() => {
        const list = [...(jobs ?? [])];
        if (sort === "match") list.sort((a, b) => (b.cv_match_score ?? -1) - (a.cv_match_score ?? -1));
        if (sort === "company") list.sort((a, b) => (a.company ?? "").localeCompare(b.company ?? ""));
        return list;
    }, [jobs, sort]);

    const by = stats?.by_status ?? { applied: 0, tracking: 0, interview: 0, rejected: 0, offer: 0 };
    const total = stats?.total ?? 0;
    const boardColumns: JobApplication["status"][] =
        statusFilter && statusFilter !== "all" ? [statusFilter as JobApplication["status"]] : ["tracking", "applied", "interview", "offer"];

    const resetForm = () => {
        setFormData({ ...emptyForm });
        setEditingJob(null);
        setShowFollowUpFields(false);
    };

    const openAddModal = (status: JobApplication["status"] = "applied") => {
        resetForm();
        setFormData({ ...emptyForm, status });
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        resetForm();
        if (searchParams.get("new")) router.replace("/dashboard/applications");
    };

    const openEditModal = (job: JobApplication) => {
        setEditingJob(job);
        setFormData({
            title: job?.title ?? "",
            company: job?.company ?? "",
            location: job?.location ?? "",
            url: job?.job_url ?? "",
            salary: job?.salary ?? "",
            type: job?.type ?? "Full-time",
            is_remote: !!job?.is_remote,
            status: (job?.status as JobApplication["status"]) ?? "applied",
            follow_up_date: job?.follow_up_date ?? "",
            follow_up_note: job?.follow_up_note ?? "",
        });
        setShowFollowUpFields(!!(job?.follow_up_date || job?.follow_up_note));
        setOpenDropdownId(null);
        setShowModal(true);
    };

    const openDeleteConfirm = (job: JobApplication) => {
        setDeletingJob(job);
        setOpenDropdownId(null);
    };
    const openDetailDrawer = (job: JobApplication) => {
        setViewingJob(job);
        setOpenDropdownId(null);
    };

    const closeDetailDrawer = () => {
        setViewingJob(null);
        handledViewIdRef.current = null;
        if (searchParams.get("view")) {
            const params = new URLSearchParams(searchParams.toString());
            params.delete("view");
            const qs = params.toString();
            router.replace(qs ? `/dashboard/applications?${qs}` : "/dashboard/applications");
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title || !formData.company) {
            toast.error("Add a job title and a company.");
            return;
        }

        let jobUrl = formData.url;
        if (jobUrl && !jobUrl.startsWith("http://") && !jobUrl.startsWith("https://")) jobUrl = "https://" + jobUrl;

        setIsSubmitting(true);
        try {
            const payload = {
                title: formData.title,
                company: formData.company,
                location: formData.location || "Not specified",
                url: jobUrl,
                salary: formData.salary || null,
                type: formData.type,
                is_remote: formData.is_remote,
                status: formData.status,
                follow_up_date: formData.follow_up_date || null,
                follow_up_note: formData.follow_up_note || null,
            };

            if (editingJob) {
                await api.put(`/jobs/${editingJob.id}`, payload);
                toast.success("Job updated.");
            } else {
                await api.post("/jobs", payload);
                toast.success("Job added.");
            }
            closeModal();
            fetchJobs();
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Something went wrong.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deletingJob) return;
        setIsDeleting(true);
        try {
            await api.delete(`/jobs/${deletingJob.id}`);
            toast.success(`${deletingJob.company} — ${deletingJob.title} removed.`);
            setDeletingJob(null);
            fetchJobs();
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Couldn’t delete that job.");
        } finally {
            setIsDeleting(false);
        }
    };

    const filterPills: { key: string; label: string; count: number }[] = [
        { key: "all", label: "All", count: total },
        ...STAGES.map((s) => ({ key: s, label: stageLabel[s], count: by[s] })),
    ];

    return (
        <div className="space-y-6">
            <PageHead
                title="My jobs"
                subtitle={`${total} job${total === 1 ? "" : "s"} · ${by.interview} in interview · ${by.offer} offer${by.offer === 1 ? "" : "s"}`}
                actions={
                    <>
                        <Segmented
                            value={viewMode}
                            onChange={setViewMode}
                            options={[
                                { value: "list", label: "List" },
                                { value: "board", label: "Board" },
                            ]}
                        />
                        <Button variant="primary" icon={Plus} onClick={() => openAddModal()}>
                            Add job
                        </Button>
                    </>
                }
            />

            {/* Filters */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="relative w-full lg:w-[300px]">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
                    <input
                        type="text"
                        placeholder="Search by company or role"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className={cn(inputClass, "h-10 pl-10")}
                    />
                </div>
                <div className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                    {filterPills.map((p) => {
                        const active = (statusFilter || "all") === p.key;
                        return (
                            <button
                                key={p.key}
                                onClick={() => setStatusFilter(p.key)}
                                className={cn(
                                    "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-[13px] font-medium leading-[18px] transition-colors",
                                    active ? "border-night bg-night text-white" : "border-line bg-white text-ink-2 hover:border-line-strong"
                                )}
                            >
                                {p.label}
                                <span className={cn("font-mono text-xs", active ? "text-[#C9C9D6]" : "text-ink-4")}>{p.count}</span>
                            </button>
                        );
                    })}
                </div>
                <div className="relative lg:ml-auto">
                    <button
                        onClick={() => setSortOpen((v) => !v)}
                        className="flex h-[38px] items-center gap-1.5 rounded-[10px] border border-line bg-white px-3 text-[13px] font-medium text-ink-2 hover:border-line-strong"
                    >
                        {sortLabels[sort]}
                        <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    {sortOpen && (
                        <>
                            <div className="fixed inset-0 z-10" onClick={() => setSortOpen(false)} />
                            <div className="absolute right-0 z-20 mt-1.5 w-44 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-[0_16px_32px_-12px_rgba(29,29,39,0.18)]">
                                {(Object.keys(sortLabels) as SortKey[]).map((k) => (
                                    <button
                                        key={k}
                                        onClick={() => {
                                            setSort(k);
                                            setSortOpen(false);
                                        }}
                                        className="flex w-full items-center justify-between px-3 py-2 text-[13px] text-ink-2 hover:bg-soft hover:text-ink"
                                    >
                                        {sortLabels[k]}
                                        {sort === k && <Check className="h-3.5 w-3.5 text-brand" />}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {viewMode === "board" ? (
                <>
                    <KanbanBoard
                        columns={boardColumns}
                        counts={by}
                        jobs={sortedJobs}
                        onEdit={openEditModal}
                        onDelete={openDeleteConfirm}
                        onView={openDetailDrawer}
                        onAdd={openAddModal}
                    />
                    {(statusFilter || "all") === "all" && by.rejected > 0 && (
                        <p className="text-[13px] text-ink-4">
                            {by.rejected} rejected job{by.rejected === 1 ? " is" : "s are"} hidden from the board.{" "}
                            <button onClick={() => setStatusFilter("rejected")} className="font-medium text-brand hover:underline">
                                Show rejected
                            </button>
                        </p>
                    )}
                </>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-line bg-white">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left">
                            <thead>
                                <tr className="border-b border-line bg-soft text-xs font-medium text-ink-4">
                                    <th className="px-5 py-2.5 font-medium">Role</th>
                                    <th className="px-2 py-2.5 font-medium">Stage</th>
                                    <th className="px-2 py-2.5 font-medium">Match</th>
                                    <th className="px-2 py-2.5 font-medium">Next step</th>
                                    <th className="px-2 py-2.5 font-medium">Salary</th>
                                    <th className="px-5 py-2.5" />
                                </tr>
                            </thead>
                            <tbody>
                                {sortedJobs.map((job) => {
                                    const step = nextStep(job);
                                    return (
                                        <tr
                                            key={job.id}
                                            onClick={() => openDetailDrawer(job)}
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
                                                {job.cv_match_score != null ? `${job.cv_match_score}%` : "—"}
                                            </td>
                                            <td className="max-w-[220px] px-2">
                                                <span
                                                    className={cn(
                                                        "flex items-center gap-1.5 truncate text-[13px]",
                                                        step.tone === "overdue" ? "text-danger" : step.tone === "due" ? "text-warn" : "text-ink-2"
                                                    )}
                                                >
                                                    <step.icon className="h-3.5 w-3.5 shrink-0" />
                                                    <span className="truncate">{step.label}</span>
                                                </span>
                                            </td>
                                            <td className="px-2 text-[13px] text-ink-2">{job.salary || "—"}</td>
                                            <td className="px-5 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    {job.job_url && (
                                                        <a
                                                            href={job.job_url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            onClick={(e) => e.stopPropagation()}
                                                            aria-label="Open posting"
                                                            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-4 hover:bg-soft hover:text-ink"
                                                        >
                                                            <ExternalLink className="h-4 w-4" />
                                                        </a>
                                                    )}
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (openDropdownId === job.id) {
                                                                setOpenDropdownId(null);
                                                            } else {
                                                                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                                                                setDropdownPos({ top: rect.bottom + 6, left: rect.right - 160 });
                                                                setOpenDropdownId(job.id);
                                                            }
                                                        }}
                                                        aria-label="Job actions"
                                                        className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-4 hover:bg-soft hover:text-ink"
                                                    >
                                                        <MoreVertical className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                        {isLoading && sortedJobs.length === 0 && (
                            <div className="flex justify-center py-24">
                                <Loader2 className="h-6 w-6 animate-spin text-brand" />
                            </div>
                        )}
                        {!isLoading && sortedJobs.length === 0 && (
                            <EmptyState
                                icon={Briefcase}
                                title="No jobs found"
                                body={search ? "Nothing matches that search." : "Add a job, or save one from any job board with the extension."}
                                action={
                                    <Button variant="primary" icon={Plus} onClick={() => openAddModal()}>
                                        Add job
                                    </Button>
                                }
                            />
                        )}
                    </div>
                </div>
            )}

            {(meta?.has_more || isLoadingMore) && (
                <div ref={observerTarget} className="flex justify-center py-4 text-[13px] text-ink-4">
                    {isLoadingMore ? (
                        <span className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin text-brand" />
                            Loading more…
                        </span>
                    ) : (
                        <span className="h-6" />
                    )}
                </div>
            )}

            {/* Row actions (list view) */}
            <AnimatePresence>
                {openDropdownId !== null &&
                    (() => {
                        const targetJob = jobs.find((j) => j.id === openDropdownId);
                        if (!targetJob) return null;
                        return (
                            <>
                                <div className="fixed inset-0 z-[60]" onClick={() => setOpenDropdownId(null)} />
                                <motion.div
                                    initial={{ opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    transition={{ duration: 0.12 }}
                                    style={{ top: dropdownPos.top, left: dropdownPos.left }}
                                    className="fixed z-[70] w-40 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-[0_16px_32px_-12px_rgba(29,29,39,0.18)]"
                                >
                                    <button
                                        onClick={() => openDetailDrawer(targetJob)}
                                        className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] text-ink-2 hover:bg-soft hover:text-ink"
                                    >
                                        <FileText className="h-3.5 w-3.5" />
                                        View details
                                    </button>
                                    <button
                                        onClick={() => openEditModal(targetJob)}
                                        className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] text-ink-2 hover:bg-soft hover:text-ink"
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                        Edit
                                    </button>
                                    <div className="my-1 h-px bg-line" />
                                    <button
                                        onClick={() => openDeleteConfirm(targetJob)}
                                        className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] text-danger hover:bg-danger-bg"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Delete
                                    </button>
                                </motion.div>
                            </>
                        );
                    })()}
            </AnimatePresence>

            {/* Add / edit */}
            <AnimatePresence>
                {showModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={closeModal} />
                        <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 12 }}
                            transition={{ type: "spring", damping: 28, stiffness: 320 }}
                            className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-white"
                        >
                            <div className="flex items-start justify-between gap-4 px-6 pt-6">
                                <div>
                                    <h2 className="text-xl font-medium tracking-[-0.02em] text-ink">{editingJob ? "Edit job" : "Add a job"}</h2>
                                    <p className="mt-1 text-[13px] text-ink-3">
                                        {editingJob ? `${editingJob.company} — ${editingJob.title}` : "Track a role you found anywhere."}
                                    </p>
                                </div>
                                <button
                                    onClick={closeModal}
                                    aria-label="Close"
                                    className="flex h-9 w-9 items-center justify-center rounded-[10px] text-ink-3 hover:bg-soft hover:text-ink"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-6">
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <Field label="Job title" required>
                                        <input
                                            type="text"
                                            value={formData.title}
                                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                            placeholder="Frontend Engineer"
                                            required
                                            className={inputClass}
                                        />
                                    </Field>
                                    <Field label="Company" required>
                                        <input
                                            type="text"
                                            value={formData.company}
                                            onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                                            placeholder="Paystack"
                                            required
                                            className={inputClass}
                                        />
                                    </Field>
                                </div>

                                <Field label="Job posting URL">
                                    <input
                                        type="text"
                                        value={formData.url}
                                        onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                                        placeholder="https://boards.greenhouse.io/…"
                                        className={inputClass}
                                    />
                                </Field>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <Field label="Location">
                                        <input
                                            type="text"
                                            value={formData.location}
                                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                            placeholder="Lagos, Nigeria"
                                            className={inputClass}
                                        />
                                    </Field>
                                    <Field label="Salary">
                                        <input
                                            type="text"
                                            value={formData.salary}
                                            onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                                            placeholder="$80k – $120k"
                                            className={inputClass}
                                        />
                                    </Field>
                                </div>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <Field label="Job type">
                                        <select
                                            value={formData.type}
                                            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                            className={cn(inputClass, "cursor-pointer")}
                                        >
                                            {["Full-time", "Part-time", "Contract", "Freelance", "Internship"].map((t) => (
                                                <option key={t} value={t}>
                                                    {t}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                    <Field label="Stage">
                                        <select
                                            value={formData.status}
                                            onChange={(e) => setFormData({ ...formData, status: e.target.value as JobApplication["status"] })}
                                            className={cn(inputClass, "cursor-pointer")}
                                        >
                                            {STAGES.map((s) => (
                                                <option key={s} value={s}>
                                                    {stageLabel[s]}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                </div>

                                <div className="flex items-center justify-between rounded-xl bg-soft px-4 py-3">
                                    <span className="text-sm text-ink-2">Remote role</span>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={formData.is_remote}
                                        onClick={() => setFormData({ ...formData, is_remote: !formData.is_remote })}
                                        className={cn("relative h-6 w-10 rounded-full transition-colors", formData.is_remote ? "bg-brand" : "bg-line-strong")}
                                    >
                                        <span
                                            className={cn(
                                                "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform",
                                                formData.is_remote && "translate-x-4"
                                            )}
                                        />
                                    </button>
                                </div>

                                {!showFollowUpFields ? (
                                    <button
                                        type="button"
                                        onClick={() => setShowFollowUpFields(true)}
                                        className="flex items-center gap-1.5 text-[13px] font-medium text-brand hover:underline"
                                    >
                                        <Bell className="h-3.5 w-3.5" />
                                        Set a follow-up reminder
                                    </button>
                                ) : (
                                    <div className="space-y-3 rounded-xl border border-line p-4">
                                        <div className="flex items-center justify-between">
                                            <span className="flex items-center gap-2 text-[13px] font-medium text-ink">
                                                <Bell className="h-3.5 w-3.5 text-brand" />
                                                Follow-up reminder
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowFollowUpFields(false);
                                                    setFormData({ ...formData, follow_up_date: "", follow_up_note: "" });
                                                }}
                                                className="text-[13px] text-ink-3 hover:text-danger"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <Field label="Date">
                                                <input
                                                    type="date"
                                                    value={formData.follow_up_date}
                                                    onChange={(e) => setFormData({ ...formData, follow_up_date: e.target.value })}
                                                    min={new Date().toISOString().split("T")[0]}
                                                    className={inputClass}
                                                />
                                            </Field>
                                            <Field label="Note">
                                                <input
                                                    type="text"
                                                    value={formData.follow_up_note}
                                                    onChange={(e) => setFormData({ ...formData, follow_up_note: e.target.value })}
                                                    placeholder="Ask about the timeline"
                                                    className={inputClass}
                                                />
                                            </Field>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
                                    <Button type="button" variant="ghost" onClick={closeModal}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" variant="primary" loading={isSubmitting} icon={editingJob ? Check : Plus}>
                                        {editingJob ? "Save changes" : "Add job"}
                                    </Button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Details drawer */}
            <AnimatePresence>
                {viewingJob && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-sm"
                            onClick={closeDetailDrawer}
                        />
                        <motion.div
                            initial={{ x: "100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "100%" }}
                            transition={{ type: "spring", damping: 30, stiffness: 300 }}
                            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-line bg-white"
                        >
                            <div className="flex items-start justify-between gap-4 border-b border-line p-6">
                                <div className="flex min-w-0 items-center gap-3">
                                    <CompanyMark name={viewingJob.company} size={40} />
                                    <div className="min-w-0">
                                        <h2 className="truncate text-base font-semibold text-ink">{viewingJob.title}</h2>
                                        <p className="text-[13px] text-ink-3">{viewingJob.company}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={closeDetailDrawer}
                                    aria-label="Close"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-ink-3 hover:bg-soft hover:text-ink"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="flex flex-wrap gap-1.5 border-b border-line px-6 py-4">
                                <StageChip status={viewingJob.status} />
                                {viewingJob.cv_match_score != null && <Chip tone="blue">{viewingJob.cv_match_score}% match</Chip>}
                                {viewingJob.is_remote && <Chip>Remote</Chip>}
                                {viewingJob.type && <Chip>{viewingJob.type}</Chip>}
                                {viewingJob.location && viewingJob.location !== "Not specified" && (
                                    <Chip icon={MapPin}>{viewingJob.location}</Chip>
                                )}
                                {viewingJob.salary && (
                                    <Chip tone="green" icon={Banknote}>
                                        {viewingJob.salary}
                                    </Chip>
                                )}
                            </div>

                            <div className="flex-1 space-y-6 overflow-y-auto p-6">
                                {(viewingJob.follow_up_date || viewingJob.follow_up_note) && (
                                    <div className="flex items-start gap-3 rounded-xl bg-brand-50 p-4">
                                        <Bell className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                                        <div className="text-[13px] leading-5 text-ink-2">
                                            <div className="font-medium text-ink">{nextStep(viewingJob).label}</div>
                                        </div>
                                    </div>
                                )}
                                <div>
                                    <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-ink-4">Job description</h3>
                                    {viewingJob.description ? (
                                        <div className="rounded-xl border border-line bg-soft p-4">
                                            <RichText content={viewingJob.description} className="text-[13px] leading-[22px] text-ink-2" />
                                        </div>
                                    ) : (
                                        <p className="rounded-xl border border-line bg-soft p-4 text-[13px] text-ink-3">
                                            No description was captured for this job.
                                        </p>
                                    )}
                                </div>
                                {viewingJob.cv_match_details && (
                                    <div>
                                        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-ink-4">CV match</h3>
                                        <div className="space-y-2 rounded-xl border border-line p-4 text-[13px] leading-5">
                                            {(viewingJob.cv_match_details?.strengths ?? []).map((s, i) => (
                                                <p key={`s-${i}`} className="flex gap-2 text-ok">
                                                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                                    {s}
                                                </p>
                                            ))}
                                            {(viewingJob.cv_match_details?.gaps ?? []).map((g, i) => (
                                                <p key={`g-${i}`} className="flex gap-2 text-danger">
                                                    <X className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                                    {g}
                                                </p>
                                            ))}
                                            {viewingJob.cv_match_details?.tip && (
                                                <p className="border-t border-line pt-2 text-ink-2">{viewingJob.cv_match_details.tip}</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center gap-3 border-t border-line p-5">
                                {viewingJob.job_url && (
                                    <a
                                        href={viewingJob.job_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex h-[42px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-brand text-sm font-medium text-white hover:bg-brand-deep"
                                    >
                                        <ExternalLink className="h-4 w-4" />
                                        Open posting
                                    </a>
                                )}
                                <Button
                                    className="flex-1"
                                    icon={Pencil}
                                    onClick={() => {
                                        const job = viewingJob;
                                        closeDetailDrawer();
                                        openEditModal(job);
                                    }}
                                >
                                    Edit
                                </Button>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Delete confirmation */}
            <AnimatePresence>
                {deletingJob && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setDeletingJob(null)} />
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 8 }}
                            className="relative w-full max-w-sm rounded-2xl border border-line bg-white p-6 text-center"
                        >
                            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-danger-bg">
                                <Trash2 className="h-5 w-5 text-danger" />
                            </div>
                            <h3 className="text-lg font-medium text-ink">Delete this job?</h3>
                            <p className="mt-1.5 text-[13px] leading-5 text-ink-3">
                                <span className="font-medium text-ink">
                                    {deletingJob.company} — {deletingJob.title}
                                </span>{" "}
                                will be removed from your pipeline for good.
                            </p>
                            <div className="mt-6 flex gap-3">
                                <Button className="flex-1" onClick={() => setDeletingJob(null)}>
                                    Cancel
                                </Button>
                                <button
                                    onClick={handleDelete}
                                    disabled={isDeleting}
                                    className="inline-flex h-[42px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-danger text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                                >
                                    {isDeleting && <Loader2 className="h-4 w-4 animate-spin" />}
                                    Delete
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
