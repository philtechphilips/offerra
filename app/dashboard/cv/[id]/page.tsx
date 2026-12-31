"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, FileText, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { cvName, EMPTY_CV, type CvDocument, type CvRecord } from "@/app/lib/cv";
import { errorMessage } from "@/app/lib/errors";
import { cn } from "@/app/lib/utils";
import { Button, EmptyState, FormField, Segmented, inputClass, textareaClass } from "@/components/dashboard/ui";
import { CvPaper } from "@/components/cv/CvPaper";
import { DownloadMenu, useTemplate } from "@/components/cv/DownloadMenu";

export default function CvEditorPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [record, setRecord] = useState<CvRecord | null>(null);
    const [missing, setMissing] = useState(false);

    useEffect(() => {
        api.get("/cv")
            .then((res) => {
                const found = (res.data?.cvs ?? []).find((c: CvRecord) => String(c.id) === id);
                if (found) setRecord(found);
                else setMissing(true);
            })
            .catch(() => setMissing(true));
    }, [id]);

    if (missing) {
        return (
            <EmptyState
                icon={FileText}
                title="That CV isn’t here"
                body="It may have been deleted. Your other CVs are on your profile."
                action={
                    <Button variant="primary" href="/dashboard/profile">
                        See your CVs
                    </Button>
                }
                className="py-24"
            />
        );
    }
    if (!record) {
        return (
            <div className="grid animate-pulse gap-12 pt-14 lg:grid-cols-2">
                <div className="h-[600px] rounded-[20px] bg-soft" />
                <div className="hidden h-[600px] rounded-[14px] bg-soft lg:block" />
            </div>
        );
    }
    return <Editor record={record} />;
}

type SaveState = "saved" | "waiting" | "saving" | "failed";

function Editor({ record }: { record: CvRecord }) {
    const [cv, setCv] = useState<CvDocument>(() => ({ ...EMPTY_CV, ...record.document }));
    const [name, setName] = useState(cvName(record));
    const [state, setState] = useState<SaveState>("saved");
    const [tab, setTab] = useState<"edit" | "preview">("edit");
    const [template, setTemplate] = useTemplate();
    const latest = useRef({ cv, name });
    useEffect(() => {
        latest.current = { cv, name };
    });
    const first = useRef(true);
    const pending = useRef(false);

    const save = useCallback(async () => {
        pending.current = false;
        setState("saving");
        try {
            await api.put(`/cv/${record.id}`, { document: tidy(latest.current.cv), profile_name: latest.current.name.trim() || "Untitled CV" });
            setState((s) => (s === "saving" ? "saved" : s));
        } catch (err) {
            setState("failed");
            toast.error(errorMessage(err, "Your changes didn’t save."));
        }
    }, [record.id]);

    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        setState("waiting");
        pending.current = true;
        const timer = setTimeout(save, 900);
        return () => clearTimeout(timer);
    }, [cv, name, save]);

    // Leaving the page straight after typing still saves.
    useEffect(
        () => () => {
            if (pending.current) save();
        },
        [save]
    );

    const set = <K extends keyof CvDocument>(key: K, value: CvDocument[K]) => setCv((c) => ({ ...c, [key]: value }));
    const patch = <K extends "work_experience" | "projects" | "education" | "links" | "custom_sections">(key: K, index: number, change: Partial<CvDocument[K][number]>) =>
        setCv((c) => ({ ...c, [key]: (c[key] as object[]).map((item, i) => (i === index ? { ...item, ...change } : item)) }));
    const add = (key: "work_experience" | "projects" | "education" | "links" | "custom_sections", item: object) => setCv((c) => ({ ...c, [key]: [...(c[key] as object[]), item] }));
    const drop = (key: "work_experience" | "projects" | "education" | "links" | "custom_sections", index: number) => setCv((c) => ({ ...c, [key]: (c[key] as object[]).filter((_, i) => i !== index) }));
    const move = (key: "work_experience" | "projects" | "education", index: number, by: number) =>
        setCv((c) => {
            const list = [...(c[key] as object[])];
            const to = index + by;
            if (to < 0 || to >= list.length) return c;
            [list[index], list[to]] = [list[to], list[index]];
            return { ...c, [key]: list };
        });

    return (
        <div className="space-y-8">
            <div className="space-y-5">
                <Link href="/dashboard/profile" className="inline-flex items-center gap-2 text-[15px] font-medium text-ink-3 hover:text-ink">
                    <ArrowLeft className="h-4 w-4" />
                    Your CVs
                </Link>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            aria-label="Name of this CV"
                            className="-mx-2 w-full truncate rounded-xl border border-transparent px-2 py-1 font-display text-[28px] font-medium leading-9 tracking-[-0.03em] text-ink outline-none transition-colors hover:bg-soft focus:border-brand focus:bg-white sm:text-[34px] sm:leading-[42px]"
                        />
                        <p className={cn("mt-1 text-[15px]", state === "failed" ? "text-danger" : "text-ink-3")} role="status">
                            {state === "saved" ? "All changes saved" : state === "failed" ? "Not saved yet. Keep this page open and check your connection." : "Saving…"}
                        </p>
                    </div>
                    <DownloadMenu cv={cv} template={template} onTemplate={setTemplate} variant="primary" />
                </div>
            </div>

            <div className="lg:hidden">
                <Segmented
                    value={tab}
                    onChange={setTab}
                    options={[
                        { value: "edit", label: "Edit" },
                        { value: "preview", label: "Preview" },
                    ]}
                />
            </div>

            <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className={cn("min-w-0 space-y-11", tab === "preview" && "hidden lg:block")}>
                    <Section title="You">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Text label="Full name" value={cv.full_name} onChange={(v) => set("full_name", v)} />
                            <Text label="Job title" value={cv.current_title} onChange={(v) => set("current_title", v)} />
                            <Text label="Email" type="email" value={cv.email} onChange={(v) => set("email", v)} />
                            <Text label="Phone" type="tel" value={cv.phone} onChange={(v) => set("phone", v)} />
                            <Text label="Location" value={cv.location} onChange={(v) => set("location", v)} />
                        </div>
                        <div className="space-y-2.5">
                            <p className="text-sm font-medium text-ink">Links</p>
                            {cv.links.map((link, i) => (
                                <div key={i} className="flex gap-2">
                                    <input aria-label="Link" value={link.value} onChange={(e) => patch("links", i, { value: e.target.value })} placeholder="github.com/yourname" className={inputClass} />
                                    <Remove label="Remove link" onClick={() => drop("links", i)} />
                                </div>
                            ))}
                            <Add onClick={() => add("links", { label: "Link", value: "" })}>Add a link</Add>
                        </div>
                    </Section>

                    <Section title="Summary">
                        <Grow label="Summary" value={cv.summary} onChange={(v) => set("summary", v)} placeholder="Two or three sentences: what you do, for how long, and what you’re best at." />
                    </Section>

                    <Section title="Experience" action={<Add onClick={() => add("work_experience", { title: "", company: "", duration: "", location: "", bullets: [""] })}>Add a role</Add>}>
                        {cv.work_experience.map((role, i) => (
                            <Item key={i} name={role.title || role.company || "New role"} index={i} count={cv.work_experience.length} onMove={(by) => move("work_experience", i, by)} onRemove={() => drop("work_experience", i)}>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Text label="Role" value={role.title} onChange={(v) => patch("work_experience", i, { title: v })} />
                                    <Text label="Company" value={role.company} onChange={(v) => patch("work_experience", i, { company: v })} />
                                    <Text label="Dates" value={role.duration} placeholder="Mar 2022 to now" onChange={(v) => patch("work_experience", i, { duration: v })} />
                                    <Text label="Location" value={role.location} onChange={(v) => patch("work_experience", i, { location: v })} />
                                </div>
                                <Bullets items={role.bullets} onChange={(bullets) => patch("work_experience", i, { bullets })} />
                            </Item>
                        ))}
                    </Section>

                    <Section title="Projects" action={<Add onClick={() => add("projects", { name: "", description: "", url: "" })}>Add a project</Add>}>
                        {cv.projects.map((project, i) => (
                            <Item key={i} name={project.name || "New project"} index={i} count={cv.projects.length} onMove={(by) => move("projects", i, by)} onRemove={() => drop("projects", i)}>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Text label="Name" value={project.name} onChange={(v) => patch("projects", i, { name: v })} />
                                    <Text label="Link" value={project.url} onChange={(v) => patch("projects", i, { url: v })} />
                                </div>
                                <Grow label="What it is" value={project.description} onChange={(v) => patch("projects", i, { description: v })} />
                            </Item>
                        ))}
                    </Section>

                    <Section title="Skills">
                        <Tags label="Skills" items={cv.skills} onChange={(v) => set("skills", v)} placeholder="Type a skill and press Enter" />
                    </Section>

                    <Section title="Education" action={<Add onClick={() => add("education", { degree: "", institution: "", year: "", gpa: "" })}>Add a school</Add>}>
                        {cv.education.map((school, i) => (
                            <Item key={i} name={school.degree || school.institution || "New entry"} index={i} count={cv.education.length} onMove={(by) => move("education", i, by)} onRemove={() => drop("education", i)}>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Text label="Degree" value={school.degree} onChange={(v) => patch("education", i, { degree: v })} />
                                    <Text label="School" value={school.institution} onChange={(v) => patch("education", i, { institution: v })} />
                                    <Text label="Year" value={school.year} onChange={(v) => patch("education", i, { year: v })} />
                                    <Text label="Grade" value={school.gpa} onChange={(v) => patch("education", i, { gpa: v })} />
                                </div>
                            </Item>
                        ))}
                    </Section>

                    <Section title="Certifications">
                        <Tags label="Certifications" items={cv.certifications} onChange={(v) => set("certifications", v)} placeholder="Type a certification and press Enter" />
                    </Section>

                    <Section title="Languages">
                        <Tags label="Languages" items={cv.languages} onChange={(v) => set("languages", v)} placeholder="Type a language and press Enter" />
                    </Section>

                    <Section title="Anything else" action={<Add onClick={() => add("custom_sections", { title: "", content: "" })}>Add a section</Add>}>
                        {cv.custom_sections.map((section, i) => (
                            <div key={i} className="space-y-4 border-t border-line pt-5 first:border-0 first:pt-0">
                                <div className="flex items-end gap-2">
                                    <div className="flex-1">
                                        <Text label="Heading" value={section.title} onChange={(v) => patch("custom_sections", i, { title: v })} />
                                    </div>
                                    <Remove label="Remove section" onClick={() => drop("custom_sections", i)} />
                                </div>
                                <Grow label="Text" value={section.content} onChange={(v) => patch("custom_sections", i, { content: v })} />
                            </div>
                        ))}
                    </Section>
                </div>

                <div className={cn("min-w-0 lg:sticky lg:top-8 lg:block lg:max-h-[calc(100dvh-140px)] lg:overflow-y-auto", tab === "edit" && "hidden")}>
                    <CvPaper cv={tidy(cv)} template={template} />
                </div>
            </div>
        </div>
    );
}

/** The CV without empty lines, for saving and for the page. */
function tidy(cv: CvDocument): CvDocument {
    return {
        ...cv,
        links: cv.links.filter((l) => l.value.trim()),
        work_experience: cv.work_experience.filter((r) => r.title || r.company || r.bullets.some((b) => b.trim())).map((r) => ({ ...r, bullets: r.bullets.filter((b) => b.trim()) })),
        projects: cv.projects.filter((p) => p.name || p.description),
        education: cv.education.filter((e) => e.degree || e.institution),
        custom_sections: cv.custom_sections.filter((s) => s.title || s.content),
    };
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
    return (
        <section className="space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
                <h2 className="font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink">{title}</h2>
                {action}
            </div>
            {children}
        </section>
    );
}

const iconButton = "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-4 outline-none transition-colors hover:bg-soft hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/15 disabled:opacity-30";

function Remove({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <button type="button" aria-label={label} title={label} onClick={onClick} className={cn(iconButton, "h-[46px] hover:bg-danger-bg hover:text-danger")}>
            <X className="h-[18px] w-[18px]" />
        </button>
    );
}

function Add({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
    return (
        <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 rounded-lg py-1 text-[15px] font-medium text-brand outline-none hover:text-brand-deep focus-visible:ring-4 focus-visible:ring-brand/15">
            <Plus className="h-4 w-4" />
            {children}
        </button>
    );
}

function Item({ name, index, count, onMove, onRemove, children }: { name: string; index: number; count: number; onMove: (by: number) => void; onRemove: () => void; children: React.ReactNode }) {
    return (
        <div className="space-y-5 border-t border-line pt-5 first-of-type:border-0 first-of-type:pt-0">
            <div className="flex items-center justify-between gap-3">
                <h3 className="truncate text-base font-medium text-ink">{name}</h3>
                <div className="flex">
                    {count > 1 && (
                        <>
                            <button type="button" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(-1)} className={iconButton}>
                                <ArrowUp className="h-[18px] w-[18px]" />
                            </button>
                            <button type="button" aria-label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(1)} className={iconButton}>
                                <ArrowDown className="h-[18px] w-[18px]" />
                            </button>
                        </>
                    )}
                    <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className={cn(iconButton, "hover:bg-danger-bg hover:text-danger")}>
                        <Trash2 className="h-[18px] w-[18px]" />
                    </button>
                </div>
            </div>
            {children}
        </div>
    );
}

function Text({ label, value, onChange, type = "text", placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
    return (
        <FormField label={label}>
            <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputClass} />
        </FormField>
    );
}

function AutoArea({ value, onChange, className, ...rest }: { value: string; onChange: (v: string) => void } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value">) {
    const ref = useRef<HTMLTextAreaElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight + 2}px`;
    }, [value]);
    return <textarea ref={ref} rows={1} value={value} onChange={(e) => onChange(e.target.value)} className={cn(textareaClass, "overflow-hidden px-3.5 py-2.5", className)} {...rest} />;
}

function Grow({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
    return <AutoArea aria-label={label} value={value} onChange={onChange} placeholder={placeholder} className="min-h-[96px]" />;
}

function Bullets({ items, onChange }: { items: string[]; onChange: (items: string[]) => void }) {
    const list = useRef<HTMLDivElement>(null);
    const focus = (i: number) => requestAnimationFrame(() => list.current?.querySelectorAll("textarea")[i]?.focus());
    const rows = items.length ? items : [""];
    return (
        <div className="space-y-2.5">
            <p className="text-sm font-medium text-ink">What you did</p>
            <div ref={list} className="space-y-2">
                {rows.map((bullet, i) => (
                    <div key={i} className="flex gap-2">
                        <AutoArea
                            aria-label={`Line ${i + 1}`}
                            value={bullet}
                            placeholder="What you did, and what came of it"
                            onChange={(v) => onChange(rows.map((b, j) => (j === i ? v : b)))}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    onChange([...rows.slice(0, i + 1), "", ...rows.slice(i + 1)]);
                                    focus(i + 1);
                                } else if (e.key === "Backspace" && !bullet && rows.length > 1) {
                                    e.preventDefault();
                                    onChange(rows.filter((_, j) => j !== i));
                                    focus(Math.max(0, i - 1));
                                }
                            }}
                        />
                        <Remove label="Remove line" onClick={() => onChange(rows.filter((_, j) => j !== i))} />
                    </div>
                ))}
            </div>
            <Add
                onClick={() => {
                    onChange([...rows, ""]);
                    focus(rows.length);
                }}
            >
                Add a line
            </Add>
        </div>
    );
}

function Tags({ label, items, onChange, placeholder }: { label: string; items: string[]; onChange: (items: string[]) => void; placeholder: string }) {
    const [draft, setDraft] = useState("");
    const commit = (text: string) => {
        const have = new Set(items.map((i) => i.toLowerCase()));
        const next = text
            .split(",")
            .map((t) => t.trim())
            .filter((t) => t && !have.has(t.toLowerCase()));
        if (next.length) onChange([...items, ...next]);
        setDraft("");
    };
    return (
        <div className="space-y-3">
            {items.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                    {items.map((item) => (
                        <li key={item} className="flex items-center gap-1 rounded-[10px] bg-brand-50 py-1.5 pl-3 pr-1.5 text-[15px] text-ink">
                            {item}
                            <button type="button" aria-label={`Remove ${item}`} onClick={() => onChange(items.filter((i) => i !== item))} className="rounded-md p-1 text-ink-4 hover:bg-white hover:text-danger">
                                <X className="h-3.5 w-3.5" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <input
                aria-label={`Add to ${label.toLowerCase()}`}
                value={draft}
                placeholder={placeholder}
                onChange={(e) => (e.target.value.endsWith(",") ? commit(e.target.value) : setDraft(e.target.value))}
                onKeyDown={(e) => {
                    if (e.key === "Enter") {
                        e.preventDefault();
                        commit(draft);
                    }
                }}
                onBlur={() => draft && commit(draft)}
                className={inputClass}
            />
        </div>
    );
}
