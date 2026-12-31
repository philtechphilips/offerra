"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/app/lib/utils";
import { errorMessage } from "@/app/lib/errors";
import { jobPlace, nextStep } from "@/app/lib/jobs";
import { useJobStore, type JobApplication } from "@/app/store/jobStore";
import { CompanyMark, stageLabel } from "@/components/dashboard/ui";
import { STAGES } from "@/components/dashboard/JobForm";

type Status = JobApplication["status"];

/** Each lane starts a little higher than the one before it: the steps from the landing page. */
const RISE: Partial<Record<Status, string>> = { tracking: "lg:mt-9", applied: "lg:mt-6", interview: "lg:mt-3" };

const EMPTY: Record<Status, string> = {
    tracking: "Jobs you save land here.",
    applied: "Drag a job here once you’ve applied.",
    interview: "Somebody replied? Drag it here.",
    offer: "This one’s waiting for you.",
    rejected: "Nothing here. Long may it last.",
};

function MoveMenu({ job, onMove, onEdit, onDelete, light }: { job: JobApplication; onMove: (s: Status) => void; onEdit: () => void; onDelete: () => void; light?: boolean }) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;
        const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
        const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", down);
        document.addEventListener("keydown", key);
        return () => {
            document.removeEventListener("mousedown", down);
            document.removeEventListener("keydown", key);
        };
    }, [open]);
    const item = "flex w-full items-center rounded-lg px-3 py-2 text-left text-[15px] text-ink-2 hover:bg-soft hover:text-ink";
    const act = (fn: () => void) => () => {
        setOpen(false);
        fn();
    };
    return (
        <div ref={ref} className="absolute right-2.5 top-2.5">
            <button
                onClick={() => setOpen((o) => !o)}
                aria-label={`Options for ${job.title} at ${job.company}`}
                aria-expanded={open}
                className={cn("flex h-8 w-8 items-center justify-center rounded-lg text-ink-4 outline-none transition-opacity hover:bg-soft hover:text-ink focus-visible:opacity-100 focus-visible:ring-4 focus-visible:ring-brand/20 lg:opacity-0 lg:group-hover:opacity-100", open && "bg-soft text-ink lg:opacity-100", light && "text-ink-3")}
            >
                <MoreHorizontal className="h-[18px] w-[18px]" />
            </button>
            {open && (
                <div className="absolute right-0 top-9 z-30 w-52 rounded-2xl border border-line-strong bg-white p-1.5">
                    <p className="px-3 pb-1 pt-1.5 text-sm text-ink-4">Move to</p>
                    {STAGES.filter((s) => s !== job.status).map((s) => (
                        <button key={s} onClick={act(() => onMove(s))} className={item}>
                            {stageLabel[s]}
                        </button>
                    ))}
                    <div className="mx-3 my-1.5 h-px bg-line" />
                    <button onClick={act(onEdit)} className={item}>
                        Edit details
                    </button>
                    <button onClick={act(onDelete)} className={cn(item, "text-danger hover:bg-danger-bg hover:text-danger")}>
                        Delete
                    </button>
                </div>
            )}
        </div>
    );
}

export default function KanbanBoard({ columns, jobs, onEdit, onDelete, onAdd }: { columns: Status[]; jobs: JobApplication[]; onEdit: (job: JobApplication) => void; onDelete: (job: JobApplication) => void; onAdd: (status: Status) => void }) {
    const updateJobStatus = useJobStore((s) => s.updateJobStatus);
    const [dragging, setDragging] = useState<string | null>(null);
    const [over, setOver] = useState<Status | null>(null);

    const move = async (job: JobApplication, status: Status) => {
        if (job.status === status) return;
        try {
            await updateJobStatus(job.id, status);
            toast.success(status === "offer" ? `An offer from ${job.company}. Well done!` : `${job.company} moved to ${stageLabel[status]}.`);
        } catch (err) {
            toast.error(errorMessage(err, "That move didn’t save, so it’s back where it was."));
        }
    };

    return (
        // The lanes share the width once each gets enough of it; until then the board scrolls sideways, edge to edge.
        <div className="@container">
            <div className="-mx-4 snap-x scroll-px-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-10 lg:scroll-px-10 lg:px-10 @4xl:mx-0 @4xl:overflow-visible @4xl:px-0">
                {/* 418px: everything above the board, the link below it and the page's own margin. */}
                <div
                    className="grid min-w-max grid-cols-[repeat(var(--lanes),minmax(262px,1fr))] items-stretch gap-4 lg:min-h-[calc(100dvh-418px)] @4xl:min-w-0 @4xl:grid-cols-[repeat(var(--lanes),minmax(0,1fr))]"
                    style={{ "--lanes": columns.length } as CSSProperties}
                >
                    {columns.map((status) => {
                        const list = jobs.filter((j) => j.status === status);
                        const offer = status === "offer";
                        const target = over === status && dragging !== null;
                        return (
                            <section
                                key={status}
                                aria-label={stageLabel[status]}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setOver(status);
                                }}
                                onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    const job = jobs.find((j) => j.id === dragging);
                                    setOver(null);
                                    setDragging(null);
                                    if (job) move(job, status);
                                }}
                                className={cn(
                                    "flex min-h-[460px] snap-start flex-col gap-2.5 rounded-[22px] p-3 transition-colors duration-200",
                                    columns.length > 1 && RISE[status],
                                    offer ? (target ? "bg-brand-deep" : "bg-brand") : target ? "bg-brand-100" : "bg-soft"
                                )}
                            >
                                <div className="flex items-center justify-between pl-2">
                                    <h2 className={cn("flex items-baseline gap-2 font-display text-[17px] font-medium", offer ? "text-white" : "text-ink")}>
                                        {stageLabel[status]}
                                        <span className={cn("text-[15px] tabular-nums", offer ? "text-white/75" : "text-ink-4")}>{list.length}</span>
                                    </h2>
                                    <button
                                        onClick={() => onAdd(status)}
                                        aria-label={`Add a job to ${stageLabel[status]}`}
                                        className={cn("flex h-9 w-9 items-center justify-center rounded-[10px] outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20", offer ? "text-white hover:bg-white/15" : "text-ink-3 hover:bg-white hover:text-ink")}
                                    >
                                        <Plus className="h-[18px] w-[18px]" />
                                    </button>
                                </div>

                                {list.map((job) => {
                                    const step = nextStep(job);
                                    const place = job.is_remote ? "Remote" : jobPlace(job);
                                    return (
                                        <article
                                            key={job.id}
                                            draggable
                                            onDragStart={(e) => {
                                                e.dataTransfer.effectAllowed = "move";
                                                e.dataTransfer.setData("text/plain", job.id);
                                                setDragging(job.id);
                                            }}
                                            onDragEnd={() => {
                                                setDragging(null);
                                                setOver(null);
                                            }}
                                            className={cn("group relative cursor-grab rounded-2xl bg-white transition-[opacity,outline-color] outline-1 outline-transparent hover:outline-brand-300 active:cursor-grabbing", dragging === job.id && "opacity-40")}
                                        >
                                            <Link href={`/dashboard/applications/${job.id}`} draggable={false} className="block rounded-2xl p-4 outline-none focus-visible:ring-4 focus-visible:ring-brand/25">
                                                <span className="flex items-center gap-3 pr-7">
                                                    <CompanyMark name={job.company} size={36} />
                                                    <span className="min-w-0">
                                                        <span className="block truncate text-[15px] font-medium leading-5 text-ink">{job.company}</span>
                                                        <span className="block truncate text-sm leading-5 text-ink-3">{place || job.type}</span>
                                                    </span>
                                                </span>
                                                <span className="mt-3 block text-base font-medium leading-[22px] text-ink">{job.title}</span>
                                                <span className="mt-2.5 flex items-end justify-between gap-3 text-sm">
                                                    <span className={cn("min-w-0", step.tone === "overdue" ? "font-medium text-danger" : step.tone === "due" ? "font-medium text-warn" : "text-ink-3")}>{step.label}</span>
                                                    {job.cv_match_score != null && <span className="shrink-0 font-medium tabular-nums text-brand">{job.cv_match_score}%</span>}
                                                </span>
                                            </Link>
                                            <MoveMenu job={job} onMove={(s) => move(job, s)} onEdit={() => onEdit(job)} onDelete={() => onDelete(job)} />
                                        </article>
                                    );
                                })}

                                {(list.length === 0 || target) && (
                                    <div className={cn("flex min-h-[96px] items-center justify-center rounded-2xl border-2 border-dashed px-5 text-center text-[15px] leading-[22px]", offer ? "border-white/35 text-white/85" : target ? "border-brand-300 text-brand-deep" : "border-line-strong text-ink-3")}>
                                        {target ? "Let go to move it here" : EMPTY[status]}
                                    </div>
                                )}
                            </section>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
