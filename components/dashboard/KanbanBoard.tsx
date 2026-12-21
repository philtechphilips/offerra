"use client";

import { useState } from "react";
import { ExternalLink, MoreVertical, Pencil, Trash2, FileText, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/app/lib/utils";
import { nextStep, shortAgo } from "@/app/lib/jobs";
import { useJobStore, type JobApplication } from "@/app/store/jobStore";
import { Chip, CompanyMark, stageLabel } from "@/components/dashboard/ui";

const dot: Record<JobApplication["status"], string> = {
    tracking: "bg-ink-4",
    applied: "bg-brand",
    interview: "bg-warn-dot",
    offer: "bg-ok-dot",
    rejected: "bg-danger",
};

const stepTone = {
    default: "text-ink-2",
    due: "text-warn",
    overdue: "text-danger",
};

interface KanbanCardProps {
    job: JobApplication;
    onEdit: (job: JobApplication) => void;
    onDelete: (job: JobApplication) => void;
    onView: (job: JobApplication) => void;
    isDragging: boolean;
    onDragStart: (e: React.DragEvent, job: JobApplication) => void;
}

function KanbanCard({ job, onEdit, onDelete, onView, isDragging, onDragStart }: KanbanCardProps) {
    const [showMenu, setShowMenu] = useState(false);
    const step = nextStep(job);
    const place = job.is_remote ? "Remote" : job.location && job.location !== "Not specified" ? job.location : null;

    return (
        <div
            draggable
            onDragStart={(e) => onDragStart(e, job)}
            onClick={() => onView(job)}
            className={cn(
                "cursor-grab select-none space-y-3 rounded-xl border border-line bg-white p-3.5 transition-colors hover:border-line-strong active:cursor-grabbing",
                isDragging && "opacity-40"
            )}
        >
            <div className="flex gap-2.5">
                <CompanyMark name={job.company} size={32} className="rounded-[9px] text-[13px]" />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium leading-5 text-ink">{job.title}</p>
                    <p className="truncate text-[13px] leading-[18px] text-ink-3">{[job.company, place].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="relative shrink-0">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setShowMenu(!showMenu);
                        }}
                        aria-label="Job actions"
                        className="-mr-1 -mt-0.5 flex h-6 w-6 items-center justify-center rounded-md text-ink-4 transition-colors hover:bg-soft hover:text-ink-2"
                    >
                        <MoreVertical className="h-4 w-4" />
                    </button>
                    {showMenu && (
                        <>
                            <div
                                className="fixed inset-0 z-10"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowMenu(false);
                                }}
                            />
                            <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 top-7 z-20 w-40 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-[0_16px_32px_-12px_rgba(29,29,39,0.18)]"
                            >
                                <button
                                    onClick={() => {
                                        setShowMenu(false);
                                        onView(job);
                                    }}
                                    className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] text-ink-2 hover:bg-soft hover:text-ink"
                                >
                                    <FileText className="h-3.5 w-3.5" />
                                    View details
                                </button>
                                <button
                                    onClick={() => {
                                        setShowMenu(false);
                                        onEdit(job);
                                    }}
                                    className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] text-ink-2 hover:bg-soft hover:text-ink"
                                >
                                    <Pencil className="h-3.5 w-3.5" />
                                    Edit
                                </button>
                                {job.job_url && (
                                    <a
                                        href={job.job_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => setShowMenu(false)}
                                        className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] text-ink-2 hover:bg-soft hover:text-ink"
                                    >
                                        <ExternalLink className="h-3.5 w-3.5" />
                                        Open posting
                                    </a>
                                )}
                                <div className="my-1 h-px bg-line" />
                                <button
                                    onClick={() => {
                                        setShowMenu(false);
                                        onDelete(job);
                                    }}
                                    className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] text-danger hover:bg-danger-bg"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Delete
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
                {job.cv_match_score != null && <Chip tone="blue">{job.cv_match_score}% match</Chip>}
                {job.type && <Chip>{job.type}</Chip>}
                {job.salary && <Chip>{job.salary}</Chip>}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5 text-xs leading-4">
                <span className={cn("flex min-w-0 items-center gap-1.5", stepTone[step.tone])}>
                    <step.icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{step.label}</span>
                </span>
                <span className="shrink-0 text-ink-4">{shortAgo(job.created_at)}</span>
            </div>
        </div>
    );
}

interface KanbanBoardProps {
    columns: JobApplication["status"][];
    counts: Partial<Record<JobApplication["status"], number>>;
    onEdit: (job: JobApplication) => void;
    onDelete: (job: JobApplication) => void;
    onView: (job: JobApplication) => void;
    onAdd: (status: JobApplication["status"]) => void;
    jobs: JobApplication[];
}

export default function KanbanBoard({ columns, counts, onEdit, onDelete, onView, onAdd, jobs }: KanbanBoardProps) {
    const { isLoading, updateJobStatus } = useJobStore();
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [dragOverCol, setDragOverCol] = useState<string | null>(null);
    const [updatingId, setUpdatingId] = useState<string | null>(null);

    const handleDragStart = (e: React.DragEvent, job: JobApplication) => {
        e.dataTransfer.setData("jobId", job.id);
        e.dataTransfer.setData("currentStatus", job.status);
        e.dataTransfer.effectAllowed = "move";
        setDraggingId(job.id);
    };

    const handleDragEnd = () => {
        setDraggingId(null);
        setDragOverCol(null);
    };

    const handleDrop = async (e: React.DragEvent, targetStatus: JobApplication["status"]) => {
        e.preventDefault();
        const jobId = e.dataTransfer.getData("jobId");
        const currentStatus = e.dataTransfer.getData("currentStatus") as JobApplication["status"];
        setDraggingId(null);
        setDragOverCol(null);
        if (!jobId || currentStatus === targetStatus) return;

        setUpdatingId(jobId);
        try {
            await updateJobStatus(jobId, targetStatus);
            toast.success(`Moved to ${stageLabel[targetStatus]}`);
        } catch {
            toast.error("Couldn’t update the stage. Try again.");
        } finally {
            setUpdatingId(null);
        }
    };

    if (isLoading && jobs.length === 0) {
        return (
            <div className="flex items-center justify-center py-32">
                <Loader2 className="h-7 w-7 animate-spin text-brand" />
            </div>
        );
    }

    return (
        <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
            <div
                data-reveal-group
                className="grid gap-4"
                style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(248px, 1fr))` }}
                onDragEnd={handleDragEnd}
            >
                {columns.map((status) => {
                    const colJobs = jobs.filter((j) => j?.status === status);
                    const isOver = dragOverCol === status;
                    return (
                        <div
                            key={status}
                            onDragOver={(e) => {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = "move";
                                setDragOverCol(status);
                            }}
                            onDragLeave={() => setDragOverCol(null)}
                            onDrop={(e) => handleDrop(e, status)}
                            className={cn(
                                "flex min-h-[420px] flex-col gap-2.5 rounded-[14px] p-2.5 transition-colors",
                                isOver ? "bg-brand-50 ring-2 ring-brand/30" : "bg-[#EFEFF6]"
                            )}
                        >
                            <div className="flex items-center justify-between px-1.5 py-1">
                                <span className="flex items-center gap-2">
                                    <span className={cn("h-2 w-2 rounded-full", dot[status])} />
                                    <span className="text-sm font-semibold leading-5 text-ink">{stageLabel[status]}</span>
                                    <span className="font-mono text-xs text-ink-4">{counts[status] ?? colJobs.length}</span>
                                </span>
                                <button
                                    onClick={() => onAdd(status)}
                                    aria-label={`Add a job to ${stageLabel[status]}`}
                                    className="flex h-6 w-6 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-white hover:text-ink"
                                >
                                    <Plus className="h-4 w-4" />
                                </button>
                            </div>

                            {colJobs.map((job) => (
                                <div key={job.id} className="relative">
                                    {updatingId === job.id && (
                                        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/70">
                                            <Loader2 className="h-4 w-4 animate-spin text-brand" />
                                        </div>
                                    )}
                                    <KanbanCard
                                        job={job}
                                        onEdit={onEdit}
                                        onDelete={onDelete}
                                        onView={onView}
                                        isDragging={draggingId === job.id}
                                        onDragStart={handleDragStart}
                                    />
                                </div>
                            ))}

                            {(colJobs.length === 0 || isOver) && (
                                <div
                                    className={cn(
                                        "flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center",
                                        isOver ? "border-brand bg-white" : "border-line-strong"
                                    )}
                                >
                                    <p className="text-[13px] font-medium text-ink-2">{isOver ? "Drop to move here" : "Drag a job here"}</p>
                                    {!isOver && (
                                        <p className="mt-0.5 text-xs text-ink-4">
                                            {status === "offer" ? "Offerra will remind you to review it" : "or press + to add one"}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
