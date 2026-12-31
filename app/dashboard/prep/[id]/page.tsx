"use client";

import Link from "next/link";
import { Fragment, use, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Mic, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { errorMessage } from "@/app/lib/errors";
import { readiness, starParts, toProgress, type Mark, type Progress, type Question } from "@/app/lib/practice";
import { cn } from "@/app/lib/utils";
import { Button, EmptyState } from "@/components/dashboard/ui";
import { Recorder } from "@/components/dashboard/Recorder";
import type { Draft } from "@/components/dashboard/Writer";

export default function PracticeRoomPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [missing, setMissing] = useState(false);
    useEffect(() => {
        api.get<Draft>(`/drafts/${id}`)
            .then((res) => (((res.data.content?.prep_guide as Question[]) ?? []).length ? setDraft(res.data) : setMissing(true)))
            .catch(() => setMissing(true));
    }, [id]);
    if (missing) {
        return (
            <EmptyState
                icon={Mic}
                title="Those questions aren’t here"
                body="They may have been deleted."
                action={
                    <Button variant="primary" href="/dashboard/prep">
                        Get new ones
                    </Button>
                }
                className="py-24"
            />
        );
    }
    if (!draft) return <div className="h-[520px] animate-pulse rounded-[26px] bg-soft" />;
    return <Room draft={draft} />;
}

function Room({ draft }: { draft: Draft }) {
    const guide = draft.content.prep_guide as Question[];
    const tips = (draft.content.general_tips as string[]) ?? [];
    const [progress, setProgress] = useState<Progress>(() => toProgress(draft.content.progress));
    const [index, setIndex] = useState(() => {
        const next = guide.findIndex((_, i) => toProgress(draft.content.progress)[i] !== "ready");
        return next < 0 ? 0 : next;
    });
    const [open, setOpen] = useState(false);
    const stage = useRef<HTMLDivElement>(null);
    const { ready, percent } = readiness(guide, progress);
    const item = guide[index];

    const go = (i: number) => {
        setIndex(i);
        setOpen(false);
        stage.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };

    const mark = (value: Mark) => {
        const next: Progress = { ...progress, [index]: value };
        setProgress(next);
        api.put(`/drafts/${draft.id}`, { content: { progress: next } }).catch((err) => toast.error(errorMessage(err, "That didn’t save.")));
        const following = [...guide.keys()].slice(index + 1).concat([...guide.keys()].slice(0, index)).find((i) => next[i] !== "ready");
        if (following === undefined) toast.success("That’s all of them. You’re ready.");
        else go(following);
    };

    const star = starParts(item.suggested_answer);

    return (
        <div className="space-y-9">
            <div className="space-y-5">
                <Link href={draft.job_application_id ? `/dashboard/applications/${draft.job_application_id}` : "/dashboard/prep"} className="inline-flex items-center gap-2 text-[15px] font-medium text-ink-3 hover:text-ink">
                    <ArrowLeft className="h-4 w-4" />
                    {draft.job_application_id ? "Back to the job" : "Practice"}
                </Link>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <h1 className="max-w-[1080px] font-display text-[30px] font-medium leading-[36px] tracking-[-0.03em] text-ink sm:text-[34px] sm:leading-[40px]">{draft.title}</h1>
                    <div className="w-full shrink-0 sm:w-[260px]">
                        <p className="flex justify-between text-[15px] text-ink-3">
                            <span>
                                <span className="font-medium text-ink">{ready}</span> of {guide.length} ready
                            </span>
                            <span className="font-medium tabular-nums text-ink">{percent}%</span>
                        </p>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-soft">
                            <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${percent}%` }} />
                        </div>
                    </div>
                </div>
            </div>

            <div ref={stage} className="overflow-hidden rounded-[26px] bg-night text-white">
                <div className="px-6 py-8 sm:px-12 sm:py-12">
                    <div className="flex items-center justify-between gap-4 text-[15px] text-white/75">
                        <span>
                            Question {index + 1} of {guide.length}, {item.category.toLowerCase()}
                        </span>
                        <span className="flex gap-1">
                            <button aria-label="Previous question" disabled={index === 0} onClick={() => go(index - 1)} className="flex h-10 w-10 items-center justify-center rounded-xl outline-none hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-white/30 disabled:opacity-30">
                                <ArrowLeft className="h-5 w-5" />
                            </button>
                            <button aria-label="Next question" disabled={index === guide.length - 1} onClick={() => go(index + 1)} className="flex h-10 w-10 items-center justify-center rounded-xl outline-none hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-white/30 disabled:opacity-30">
                                <ArrowRight className="h-5 w-5" />
                            </button>
                        </span>
                    </div>
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.h2
                            key={index}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.22 }}
                            className="mt-5 max-w-[860px] font-display text-[26px] font-medium leading-[33px] tracking-[-0.025em] sm:min-h-[92px] sm:text-[36px] sm:leading-[46px]"
                        >
                            {item.question}
                        </motion.h2>
                    </AnimatePresence>
                    <div className="mt-8 max-w-[860px]">
                        <Recorder key={index} />
                    </div>
                </div>

                <div className="border-t border-white/12 px-6 py-6 sm:px-12">
                    {!open ? (
                        <Button variant="light" onClick={() => setOpen(true)}>
                            Show a strong answer
                        </Button>
                    ) : (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-[860px] space-y-6 py-2">
                            {star ? (
                                <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-[92px_minmax(0,1fr)] sm:gap-y-4">
                                    {star.map((part, i) => (
                                        <Fragment key={i}>
                                            <dt className="text-base font-medium leading-[27px] text-brand-300">{part.label}</dt>
                                            <dd className="text-[17px] leading-[27px] text-white/90">{part.text}</dd>
                                        </Fragment>
                                    ))}
                                </dl>
                            ) : (
                                <p className="whitespace-pre-line text-[17px] leading-[27px] text-white/90">{item.suggested_answer}</p>
                            )}
                            {item.why_this_works && <p className="border-l-2 border-brand-300 pl-4 text-base leading-[25px] text-white/75">{item.why_this_works}</p>}
                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                <span className="mr-1 text-base text-white/75">How did yours go?</span>
                                <Button variant="outline-light" icon={RotateCcw} onClick={() => mark("again")}>
                                    Needs another go
                                </Button>
                                <Button variant="light" icon={Check} onClick={() => mark("ready")}>
                                    I’ve got this one
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>

            <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(320px,26%)] xl:gap-14">
                <section>
                    <h2 className="font-display text-[21px] font-medium tracking-[-0.02em] text-ink">All the questions</h2>
                    <ol className="mt-4 divide-y divide-line border-y border-line">
                        {guide.map((q, i) => (
                            <li key={i}>
                                <button onClick={() => go(i)} aria-current={i === index} className="group flex w-full items-start gap-4 rounded-xl py-4 text-left outline-none focus-visible:ring-4 focus-visible:ring-brand/15">
                                    <span className={cn("mt-px flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-medium tabular-nums", progress[i] === "ready" ? "bg-ok-bg text-ok" : progress[i] === "again" ? "bg-warn-bg text-warn" : i === index ? "bg-brand text-white" : "bg-soft text-ink-3")}>
                                        {progress[i] === "ready" ? <Check className="h-4 w-4" strokeWidth={2.5} /> : i + 1}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className={cn("block text-base leading-6 text-ink group-hover:text-brand", i === index && "font-medium")}>{q.question}</span>
                                        <span className="block text-[15px] text-ink-3">
                                            {q.category}
                                            {progress[i] === "again" && ", needs another go"}
                                        </span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ol>
                </section>
                {tips.length > 0 && (
                    <aside>
                        <h2 className="font-display text-[21px] font-medium tracking-[-0.02em] text-ink">On the day</h2>
                        <ul className="mt-4 space-y-3.5">
                            {tips.map((tip) => (
                                <li key={tip} className="border-l-2 border-brand-200 pl-4 text-base leading-[25px] text-ink-2">
                                    {tip}
                                </li>
                            ))}
                        </ul>
                    </aside>
                )}
            </div>
        </div>
    );
}
