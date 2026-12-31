"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, CircleAlert, CircleHelp, FileText, Mic, Minus, PenLine, Undo2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { errorMessage } from "@/app/lib/errors";
import { cn } from "@/app/lib/utils";
import { applyDecisions, jobLabel, requirementStatus, scoreCv, type CvEdit, type Decisions, type Requirement, type Tailoring } from "@/app/lib/cv";
import { Button, EmptyState, Segmented } from "@/components/dashboard/ui";
import { CvPaper } from "@/components/cv/CvPaper";
import { DownloadMenu, useTemplate } from "@/components/cv/DownloadMenu";

export default function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [tailoring, setTailoring] = useState<Tailoring | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        api.get<Tailoring>(`/cv/tailorings/${id}`)
            .then((res) => setTailoring(res.data))
            .catch(() => setFailed(true));
    }, [id]);

    if (failed) {
        return (
            <EmptyState
                icon={FileText}
                title="That tailored CV isn’t here"
                body="It may have been removed. Your main CV is safe either way."
                action={
                    <Button variant="primary" href="/dashboard/optimizer">
                        Tailor a CV
                    </Button>
                }
                className="py-24"
            />
        );
    }
    if (!tailoring) return <ReviewSkeleton />;
    return <Review tailoring={tailoring} />;
}

function ReviewSkeleton() {
    return (
        <div className="animate-pulse space-y-8 pt-2">
            <div className="h-10 w-2/3 rounded-xl bg-soft" />
            <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(360px,30%)]">
                <div className="aspect-[1/1.2] rounded-[14px] bg-soft" />
                <div className="hidden h-[420px] rounded-[22px] bg-soft lg:block" />
            </div>
        </div>
    );
}

function normalise(decisions: Partial<Decisions> | null | undefined, edits: CvEdit[]): Decisions {
    // An empty map comes back from the server as [], and old rows may miss an edit.
    const saved = decisions?.edits && !Array.isArray(decisions.edits) ? decisions.edits : {};
    return {
        edits: Object.fromEntries(edits.map((e) => [e.id, saved[e.id] ?? { on: !e.check, text: e.after }])),
        skills: Array.isArray(decisions?.skills) ? decisions.skills : [],
    };
}

function Review({ tailoring }: { tailoring: Tailoring }) {
    const { source, requirements, edits, skills_to_add: skills, gaps } = tailoring.result;
    const [decisions, setDecisions] = useState<Decisions>(() => normalise(tailoring.decisions, edits));
    const [active, setActive] = useState(0);
    const [view, setView] = useState<"review" | "final">("review");
    const [panel, setPanel] = useState<"changes" | "asked">("changes");
    const [template, setTemplate] = useTemplate();
    const [savedId, setSavedId] = useState(tailoring.saved_profile_id);
    const [dirty, setDirty] = useState(false);
    const [saving, setSaving] = useState(false);
    const paper = useRef<HTMLDivElement>(null);
    const reduced = useReducedMotion();

    const cv = useMemo(() => applyDecisions(source, edits, decisions), [source, edits, decisions]);
    const score = useMemo(() => scoreCv(requirements, cv), [requirements, cv]);
    const before = tailoring.result.score.before;
    const byTarget = useMemo(() => new Map(edits.map((e, i) => [e.target, i])), [edits]);
    const title = jobLabel(tailoring) || "this job";
    const accepted = edits.filter((e) => decisions.edits[e.id].on).length;

    // Keep every choice on the server as it's made, so leaving the page loses nothing.
    const first = useRef(true);
    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        setDirty(true);
        const timer = setTimeout(() => {
            api.put(`/cv/tailorings/${tailoring.id}`, { decisions }).catch((err) => toast.error(errorMessage(err, "Your last change didn’t save. Check your connection.")));
        }, 700);
        return () => clearTimeout(timer);
    }, [decisions, tailoring.id]);

    const go = useCallback(
        (index: number, scroll = true) => {
            setActive(index);
            setPanel("changes");
            if (scroll) {
                requestAnimationFrame(() =>
                    paper.current?.querySelector(`[data-edit="${index}"]`)?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" })
                );
            }
        },
        [reduced]
    );

    const decide = (edit: CvEdit, change: Partial<{ on: boolean; text: string }>) =>
        setDecisions((d) => ({ ...d, edits: { ...d.edits, [edit.id]: { ...d.edits[edit.id], ...change } } }));

    const answer = (edit: CvEdit, on: boolean) => {
        decide(edit, { on });
        if (active < edits.length - 1) go(active + 1);
    };

    const toggleSkill = (skill: string) =>
        setDecisions((d) => ({ ...d, skills: d.skills.includes(skill) ? d.skills.filter((s) => s !== skill) : [...d.skills, skill] }));

    const save = async () => {
        setSaving(true);
        try {
            const res = await api.post(`/cv/tailorings/${tailoring.id}/save`, { decisions });
            setSavedId(res.data.profile.id);
            setDirty(false);
            toast.success(savedId ? "Your copy is up to date." : "Saved to your CVs.");
        } catch (err) {
            toast.error(errorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const suffix = tailoring.company ? `CV ${tailoring.company}` : "CV";
    const query = tailoring.job_application_id ? `?job=${tailoring.job_application_id}` : "";

    return (
        <div className="space-y-8 pb-24 lg:pb-0">
            <div className="space-y-6">
                <Link href={tailoring.job_application_id ? `/dashboard/applications/${tailoring.job_application_id}` : "/dashboard/optimizer"} className="inline-flex items-center gap-2 text-[15px] font-medium text-ink-3 hover:text-ink">
                    <ArrowLeft className="h-4 w-4" />
                    {tailoring.job_application_id ? "Back to the job" : "Tailor another"}
                </Link>
                <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
                    <div className="min-w-0">
                        <h1 className="max-w-[1080px] font-display text-[30px] font-medium leading-[36px] tracking-[-0.03em] text-ink sm:text-[36px] sm:leading-[42px]">Your CV for {title}</h1>
                        <p className="mt-2 text-base text-ink-3">
                            {edits.length === 0
                                ? "Your CV already says what this post asks for, so there was nothing worth rewriting."
                                : `${edits.length} ${edits.length === 1 ? "line" : "lines"} rewritten. ${accepted === edits.length ? "All" : accepted} in use. Nothing is final until you save.`}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
                        <DownloadMenu cv={cv} suffix={suffix} template={template} onTemplate={setTemplate} />
                        <Button variant="primary" icon={savedId && !dirty ? Check : undefined} loading={saving} disabled={Boolean(savedId) && !dirty} onClick={save}>
                            {savedId ? (dirty ? "Update saved copy" : "Saved") : "Save this CV"}
                        </Button>
                    </div>
                </div>
            </div>

            <MatchBar before={before} now={score} />

            <AnimatePresence initial={false}>
                {savedId && !dirty && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <div className="flex flex-col gap-4 rounded-[20px] bg-ok-bg px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-base text-ink">
                                <span className="font-medium">Saved as its own copy.</span> Next for this job:
                            </p>
                            <div className="flex flex-wrap gap-2.5">
                                <Button size="sm" icon={FileText} href={`/dashboard/cover-letter${query}`}>
                                    Write the letter
                                </Button>
                                <Button size="sm" icon={Mic} href={`/dashboard/prep${query}`}>
                                    Practise questions
                                </Button>
                                <Button size="sm" icon={PenLine} href={`/dashboard/cv/${savedId}`}>
                                    Edit the whole CV
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className={cn("grid items-start gap-6 xl:gap-10", view === "review" && "lg:grid-cols-[minmax(0,1fr)_310px] xl:grid-cols-[minmax(0,1fr)_minmax(400px,30%)]")}>
                <div className={cn("min-w-0", view === "final" && "mx-auto w-full max-w-[860px]")}>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <Segmented
                            value={view}
                            onChange={setView}
                            options={[
                                { value: "review", label: "With changes shown" },
                                { value: "final", label: "Finished CV" },
                            ]}
                        />
                    </div>
                    <div ref={paper}>
                        <CvPaper
                            cv={view === "final" ? cv : { ...source, skills: cv.skills }}
                            template={template}
                            size={view === "review" ? "reading" : "page"}
                            line={(target, text) => {
                                const index = byTarget.get(target);
                                if (view === "final" || index === undefined) return text;
                                const edit = edits[index];
                                const decision = decisions.edits[edit.id];
                                return <EditedLine index={index} active={index === active} on={decision.on} before={text} after={decision.text} onOpen={() => go(index, false)} />;
                            }}
                            skill={(name) => (view === "review" && decisions.skills.includes(name) ? <mark className="rounded-[0.2em] bg-brand-100 px-[0.2em] text-inherit">{name}</mark> : name)}
                        />
                    </div>
                </div>

                <aside className={cn("fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white lg:sticky lg:top-8 lg:z-0 lg:border-0", view === "final" && "hidden")}>
                    <div className="hidden pb-4 lg:block">
                        <Segmented
                            value={panel}
                            onChange={setPanel}
                            options={[
                                { value: "changes", label: `Changes (${edits.length})` },
                                { value: "asked", label: "What they asked for" },
                            ]}
                        />
                    </div>
                    {panel === "changes" ? (
                        <div className="max-h-[46dvh] space-y-6 overflow-y-auto p-4 lg:max-h-[calc(100dvh-190px)] lg:p-0 lg:pr-1">
                            {edits.length > 0 && (
                                <ChangeCard
                                    key={edits[active].id}
                                    edit={edits[active]}
                                    index={active}
                                    total={edits.length}
                                    decision={decisions.edits[edits[active].id]}
                                    requirements={requirements}
                                    onPrev={() => go(Math.max(0, active - 1))}
                                    onNext={() => go(Math.min(edits.length - 1, active + 1))}
                                    onAnswer={(on) => answer(edits[active], on)}
                                    onText={(text) => decide(edits[active], { text, on: true })}
                                />
                            )}
                            {skills.length > 0 && (
                                <div className="hidden lg:block">
                                    <h2 className="font-display text-[18px] font-medium tracking-[-0.015em] text-ink">Add to your skills</h2>
                                    <p className="mt-1 text-[15px] leading-[22px] text-ink-3">Each of these already shows up in your work, just not in your skills list.</p>
                                    <SkillToggles skills={skills} chosen={decisions.skills} onToggle={toggleSkill} />
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="hidden max-h-[calc(100dvh-190px)] overflow-y-auto pr-1 lg:block">
                            <Asked requirements={requirements} gaps={gaps} cv={cv} onShow={(r) => {
                                const index = edits.findIndex((e) => e.requirement_ids.includes(r.id));
                                if (index >= 0) go(index);
                            }} edits={edits} />
                        </div>
                    )}
                </aside>
            </div>

            <div className="space-y-10 lg:hidden">
                {skills.length > 0 && (
                    <section>
                        <h2 className="font-display text-[21px] font-medium tracking-[-0.02em] text-ink">Add to your skills</h2>
                        <p className="mt-1 text-[15px] leading-[22px] text-ink-3">Each of these already shows up in your work, just not in your skills list.</p>
                        <SkillToggles skills={skills} chosen={decisions.skills} onToggle={toggleSkill} />
                    </section>
                )}
                <section>
                    <h2 className="mb-3 font-display text-[21px] font-medium tracking-[-0.02em] text-ink">What they asked for</h2>
                    <Asked requirements={requirements} gaps={gaps} cv={cv} edits={edits} />
                </section>
                {edits.length > 0 && <div className="h-[40dvh]" aria-hidden />}
            </div>
        </div>
    );
}

/** How much of the post the CV covers, before and now, on one line. */
function MatchBar({ before, now }: { before: number; now: number }) {
    const [shown, setShown] = useState(before);
    const last = useRef(before);
    const reduced = useReducedMotion();
    useEffect(() => {
        const controls = animate(last.current, now, { duration: reduced ? 0 : 0.8, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => {
            last.current = v;
            setShown(Math.round(v));
        } });
        return () => controls.stop();
    }, [now, reduced]);
    const lift = now - before;
    return (
        <div className="flex flex-col gap-4 border-y border-line py-5 sm:flex-row sm:items-center sm:gap-8">
            <div className="flex items-center gap-3.5">
                <span className="font-display text-[44px] font-medium leading-none tracking-[-0.04em] text-ink tabular-nums">{shown}%</span>
                <span className="text-[15px] leading-5 text-ink-3">
                    match
                    <br />
                    {lift > 0 ? `up from ${before}%` : lift < 0 ? `was ${before}%` : "same as before"}
                </span>
            </div>
            <div className="min-w-0 flex-1">
                <div className="relative h-3 overflow-hidden rounded-full bg-soft" role="img" aria-label={`Match went from ${before} to ${now} percent`}>
                    <motion.div className="absolute inset-y-0 left-0 rounded-full bg-brand" initial={{ width: `${before}%` }} animate={{ width: `${now}%` }} transition={{ duration: reduced ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }} />
                    <div className="absolute inset-y-0 left-0 rounded-full bg-brand-300" style={{ width: `${Math.min(before, now)}%` }} />
                </div>
                <p className="mt-2 text-sm text-ink-3">How much of the post your CV clearly shows. Must-haves count three times as much as nice-to-haves.</p>
            </div>
        </div>
    );
}

function EditedLine({ index, active, on, before, after, onOpen }: { index: number; active: boolean; on: boolean; before: string; after: string; onOpen: () => void }) {
    return (
        <span
            data-edit={index}
            role="button"
            tabIndex={0}
            aria-label={`Change ${index + 1}: ${on ? "in use" : "not used"}. Open it.`}
            onClick={onOpen}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpen();
                }
            }}
            className="cursor-pointer outline-none"
        >
            {on ? (
                <>
                    <del className="text-ink-4 decoration-ink-4/60">{before}</del>{" "}
                    <ins className={cn("box-decoration-clone rounded-[0.25em] px-[0.25em] py-[0.05em] no-underline transition-colors", active ? "bg-brand text-white" : "bg-brand-100 hover:bg-brand-200")}>{after}</ins>
                </>
            ) : (
                <span className={cn("box-decoration-clone rounded-[0.25em] underline decoration-brand-300 decoration-dotted decoration-2 underline-offset-[0.25em] transition-colors", active && "bg-brand-50")}>{before}</span>
            )}
        </span>
    );
}

function ChangeCard({ edit, index, total, decision, requirements, onPrev, onNext, onAnswer, onText }: {
    edit: CvEdit;
    index: number;
    total: number;
    decision: { on: boolean; text: string };
    requirements: Requirement[];
    onPrev: () => void;
    onNext: () => void;
    onAnswer: (on: boolean) => void;
    onText: (text: string) => void;
}) {
    const answers = requirements.filter((r) => edit.requirement_ids.includes(r.id));
    const box = useRef<HTMLTextAreaElement>(null);
    const changed = decision.text !== edit.after;

    useEffect(() => {
        const el = box.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight + 2}px`;
    }, [decision.text]);

    const arrow = "flex h-10 w-10 items-center justify-center rounded-xl text-ink-3 outline-none hover:bg-soft hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/15 disabled:opacity-30";
    return (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="lg:rounded-[22px] lg:border lg:border-line-strong lg:p-5">
            <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-[15px] font-medium text-ink">
                        Change {index + 1} of {total}
                    </p>
                    <p className="truncate text-sm text-ink-3">{edit.label}</p>
                </div>
                <div className="flex shrink-0">
                    <button onClick={onPrev} disabled={index === 0} aria-label="Previous change" className={arrow}>
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button onClick={onNext} disabled={index === total - 1} aria-label="Next change" className={arrow}>
                        <ChevronRight className="h-5 w-5" />
                    </button>
                </div>
            </div>

            <p className="mt-4 hidden text-[15px] leading-[23px] text-ink-4 line-through decoration-ink-4/50 lg:block">{edit.before || "Nothing here before"}</p>

            <label className="mt-3 block">
                <span className="sr-only">New wording</span>
                <textarea
                    ref={box}
                    value={decision.text}
                    onChange={(e) => onText(e.target.value)}
                    className="block max-h-[180px] w-full resize-none rounded-2xl border border-transparent bg-brand-50 px-4 py-3 text-base leading-[25px] text-ink outline-none transition-colors hover:border-brand-200 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 lg:max-h-none"
                />
            </label>
            {changed && (
                <button onClick={() => onText(edit.after)} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
                    <Undo2 className="h-3.5 w-3.5" />
                    Put the suggestion back
                </button>
            )}

            {edit.check && (
                <p className="mt-3 flex gap-2.5 rounded-2xl bg-warn-bg px-4 py-3 text-[15px] leading-[22px] text-warn">
                    <CircleAlert className="mt-0.5 h-[18px] w-[18px] shrink-0" />
                    {edit.check}
                </p>
            )}
            {edit.question && (
                <button onClick={() => box.current?.focus()} className="mt-3 flex w-full gap-2.5 rounded-2xl bg-soft px-4 py-3 text-left text-[15px] leading-[22px] text-ink-2 hover:bg-brand-50">
                    <CircleHelp className="mt-0.5 h-[18px] w-[18px] shrink-0 text-brand" />
                    {edit.question}
                </button>
            )}

            {edit.reason && <p className="mt-4 hidden text-[15px] leading-[23px] text-ink-3 lg:block">{edit.reason}</p>}
            {answers.length > 0 && (
                <p className="mt-2 hidden text-sm text-ink-3 lg:block">
                    Answers: <span className="text-ink">{answers.map((a) => a.label).join(", ")}</span>
                </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2.5">
                <Button variant={decision.on ? "secondary" : "dark"} onClick={() => onAnswer(false)}>
                    Keep mine
                </Button>
                <Button variant="primary" icon={decision.on ? Check : undefined} onClick={() => onAnswer(true)}>
                    {decision.on ? "Using this" : "Use this"}
                </Button>
            </div>
        </motion.div>
    );
}

function SkillToggles({ skills, chosen, onToggle }: { skills: string[]; chosen: string[]; onToggle: (skill: string) => void }) {
    return (
        <div className="mt-3 flex flex-wrap gap-2">
            {skills.map((skill) => {
                const on = chosen.includes(skill);
                return (
                    <button
                        key={skill}
                        aria-pressed={on}
                        onClick={() => onToggle(skill)}
                        className={cn(
                            "inline-flex h-10 items-center gap-2 rounded-[11px] border px-3.5 text-[15px] font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/15",
                            on ? "border-brand bg-brand text-white" : "border-line-strong text-ink-2 hover:border-brand-300 hover:bg-brand-50"
                        )}
                    >
                        {on && <Check className="h-4 w-4" />}
                        {skill}
                    </button>
                );
            })}
        </div>
    );
}

const STATUS_NOTE = { stated: "Clear on your CV", listed: "Listed, but not shown in your work", implied: "Hinted at, not said outright", missing: "Not on your CV" } as const;

function Asked({ requirements, gaps, cv, edits, onShow }: { requirements: Requirement[]; gaps: Tailoring["result"]["gaps"]; cv: Parameters<typeof scoreCv>[1]; edits: CvEdit[]; onShow?: (r: Requirement) => void }) {
    const advice = new Map(gaps.map((g) => [g.requirement, g.advice]));
    const groups = [
        { title: "Must have", items: requirements.filter((r) => r.importance === "must") },
        { title: "Nice to have", items: requirements.filter((r) => r.importance === "nice") },
    ].filter((g) => g.items.length);
    return (
        <div className="space-y-7">
            {groups.map((group) => (
                <section key={group.title}>
                    <h3 className="text-[15px] font-medium text-ink-3">{group.title}</h3>
                    <ul className="mt-1 divide-y divide-line">
                        {group.items.map((r) => {
                            const status = requirementStatus(r, cv);
                            const linked = onShow && edits.some((e) => e.requirement_ids.includes(r.id));
                            return (
                                <li key={r.id} className="flex gap-3 py-3.5">
                                    <span className={cn("mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full", status === "missing" ? "bg-soft text-ink-4" : status === "stated" ? "bg-ok-bg text-ok" : "bg-warn-bg text-warn")}>
                                        {status === "missing" ? <Minus className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-base font-medium leading-6 text-ink">{r.label}</p>
                                        <p className="text-[15px] leading-[22px] text-ink-3">{status === "missing" && advice.get(r.label) ? advice.get(r.label) : STATUS_NOTE[status]}</p>
                                        {linked && (
                                            <button onClick={() => onShow(r)} className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
                                                Show where
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
        </div>
    );
}
