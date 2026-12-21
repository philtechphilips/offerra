"use client";

import React, { useState, useEffect, useRef, useMemo, Fragment } from "react";
import {
    Sparkles, FileText, Loader2, ArrowRight, Download, Save, X, FileJson,
    Eye, ChevronLeft, Plus, Trash2, ChevronUp, ChevronDown, Check,
    PenLine, Palette, BrainCircuit, RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from "docx";
import { saveAs } from "file-saver";
import CVPreviewModal from "@/components/ui/CVPreviewModal";
import { Button, Card, Chip, EmptyState, FileOption, PageHead, SectionLabel, Segmented, StepCard } from "@/components/dashboard/ui";
import { HistoryMenu } from "@/components/dashboard/writer";

interface OptimizerResult {
    optimized_summary: string;
    key_skills_to_highlight: string[];
    experience_optimization: {
        company: string;
        original_title: string;
        duration: string;
        tailored_bullets: string[];
    }[];
    additional_sections?: {
        title: string;
        content: string;
    }[];
    strategic_advice: string;
}

interface EditableResume {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    jobTitle: string;
    links: { label: string, value: string }[];
    summary: string;
    skills: string[];
    experience: {
        company: string;
        title: string;
        duration: string;
        bullets: string[];
    }[];
    customSections: {
        title: string;
        content: string;
    }[];
}

type TemplateType = 'classic' | 'modern' | 'creative' | 'minimal' | 'executive';

const TEMPLATES: TemplateType[] = ['modern', 'classic', 'creative', 'minimal', 'executive'];
const JD_MAX = 20000;

/** Every string inside a value (parsed CV data, an edited resume), joined for searching. */
function collectText(value: unknown): string {
    if (value == null) return "";
    if (typeof value === "string") return value;
    if (typeof value === "number") return String(value);
    if (Array.isArray(value)) return value.map(collectText).join("\n");
    if (typeof value === "object") return Object.values(value as Record<string, unknown>).map(collectText).join("\n");
    return "";
}

function hasKeyword(text: string, keyword: string) {
    const k = keyword.trim().toLowerCase();
    if (!k) return false;
    const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, "i").test(text);
}

function words(text: string) {
    return new Set(
        text
            .toLowerCase()
            .split(/[^a-z0-9%+#.]+/)
            .map((w) => w.replace(/^\.+|\.+$/g, ""))
            .filter((w) => w.length > 2)
    );
}

/** How alike two lines are, 0–1, by shared words. */
function overlap(a: string, b: string) {
    const A = words(a);
    const B = words(b);
    if (!A.size || !B.size) return 0;
    let shared = 0;
    A.forEach((w) => B.has(w) && shared++);
    return shared / (A.size + B.size - shared);
}

function splitLines(text: unknown) {
    return String(text ?? "")
        .split("\n")
        .map((l) => l.trim().replace(/^([\u2022\u25CF\-\+*]\s*)/, ""))
        .filter(Boolean);
}

type Rewrite = { key: string; exp: number; bullet: number; company: string; before: string | null };

function formatDay(value?: string | null) {
    if (!value) return null;
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function cvTitle(cv: any) {
    return cv?.filename || cv?.profile_name || "Untitled resume";
}

function cvMeta(cv: any) {
    const updated = formatDay(cv?.parsed_at || cv?.created_at);
    return [cv?.filename && cv?.profile_name ? cv.profile_name : null, updated ? `Updated ${updated}` : null, cv?.is_active ? "Active" : null]
        .filter(Boolean)
        .join(" · ");
}

const editorInput =
    "w-full rounded-[10px] border border-line bg-white px-3 py-2.5 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-4 focus:border-brand focus:ring-4 focus:ring-brand/10";
const editorLabel = "text-xs font-semibold uppercase tracking-[0.06em] text-ink-4";
const dashedAdd =
    "flex w-full items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-line-strong py-2 text-xs font-medium text-ink-3 transition-colors hover:border-brand hover:bg-brand-50 hover:text-brand";

export default function ResumeOptimizerPage() {
    const [jobDescription, setJobDescription] = useState("");
    const [isOptimizing, setIsOptimizing] = useState(false);
    const [cvs, setCvs] = useState<any[]>([]);
    const [selectedCvId, setSelectedCvId] = useState<string | null>(null);
    const [previewCv, setPreviewCv] = useState<any | null>(null);

    const [isEditing, setIsEditing] = useState(false);
    const [resumeData, setResumeData] = useState<EditableResume | null>(null);
    const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('modern');
    const [cvName, setCvName] = useState("");
    const [savedCvId, setSavedCvId] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const [cvsLoading, setCvsLoading] = useState(true);
    const [result, setResult] = useState<OptimizerResult | null>(null);
    const [resultInfo, setResultInfo] = useState<{ seconds: number; cvId: string | null; jobLabel: string | null } | null>(null);
    const [jobLabel, setJobLabel] = useState<string | null>(null);
    const [accepted, setAccepted] = useState<Record<string, boolean>>({});
    const [editingKey, setEditingKey] = useState<string | null>(null);
    const [showAllRewrites, setShowAllRewrites] = useState(false);

    const resumeRef = useRef<HTMLDivElement>(null);
    const resultRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const fetchCVs = async () => {
            try {
                const res = await api.get('/cv');
                const list = res.data.cvs || [];
                setCvs(list);
                const active = list.find((c: any) => c.is_active) ?? list[0];
                if (active) setSelectedCvId(active.id);

                const urlParams = new URLSearchParams(window.location.search);
                const editId = urlParams.get('edit');
                if (editId) {
                    const toEdit = list.find((c: any) => c.id.toString() === editId);
                    if (toEdit) loadExistingIntoEditor(toEdit);
                }
            } catch (err) {
                console.error("Failed to load CVs");
            } finally {
                setCvsLoading(false);
            }
        };
        fetchCVs();

        // ?job=<id> fills in the description of a saved job.
        const jobId = new URLSearchParams(window.location.search).get('job');
        if (jobId) {
            api.get(`/jobs/${jobId}`)
                .then((res) => {
                    const job = res.data;
                    if (!job) return;
                    setJobLabel([job.title, job.company].filter(Boolean).join(" · ") || null);
                    if (job.description?.trim()) setJobDescription(String(job.description).slice(0, JD_MAX));
                })
                .catch(() => { /* the global handler reports errors */ });
        }
    }, []);


    const loadExistingIntoEditor = (cv: any) => {
        const parsed = cv.parsed_data || {};
        const editable: EditableResume = {
            fullName: parsed.full_name || "Your Name",
            email: parsed.email || "email@example.com",
            phone: parsed.phone || "",
            location: parsed.location || "",
            jobTitle: parsed.current_title || "",
            links: parsed.links || [],
            summary: parsed.summary || "",
            skills: parsed.skills || [],
            experience: (parsed.work_experience || []).map((exp: any) => ({
                company: exp.company || "",
                title: exp.title || "",
                duration: exp.duration || "",
                bullets: (exp.description || "").split('\n').filter((l: string) => l.trim())
            })),
            customSections: parsed.custom_sections || []
        };
        setResumeData(editable);
        setCvName(cv.profile_name || `Optimized: ${editable.fullName}`);
        setSavedCvId(cv.id);
        setResult(null);
        setResultInfo(null);
        setIsEditing(true);
    };

    const handleOptimize = async () => {
        if (!jobDescription.trim()) {
            toast.error("Please paste a job description first.");
            return;
        }
        setIsOptimizing(true);
        const startedAt = Date.now();
        const loadingId = toast.loading("Rewriting your CV for this role...");
        try {
            const res = await api.post('/cv/refactor', {
                job_description: jobDescription,
                cv_id: selectedCvId
            });
            const optimized: OptimizerResult = res.data;
            const sourceCv = cvs.find(c => c.id === selectedCvId);
            const parsed = sourceCv?.parsed_data || {};

            const extraLinks = [];
            if (parsed.linkedin) extraLinks.push({ label: "LinkedIn", value: parsed.linkedin });
            if (parsed.github) extraLinks.push({ label: "GitHub", value: parsed.github });
            if (parsed.portfolio) extraLinks.push({ label: "Portfolio", value: parsed.portfolio });

            const editable: EditableResume = {
                fullName: parsed.full_name || "Your Name",
                email: parsed.email || "email@example.com",
                phone: parsed.phone || "",
                location: parsed.location || "",
                jobTitle: parsed.current_title || (optimized.experience_optimization?.[0]?.original_title) || "",
                links: extraLinks,
                summary: optimized.optimized_summary ?? "",
                skills: optimized.key_skills_to_highlight ?? [],
                experience: (optimized.experience_optimization ?? []).map(exp => ({
                    company: exp?.company ?? "",
                    title: exp?.original_title ?? "",
                    duration: exp?.duration || "",
                    bullets: exp?.tailored_bullets ?? [],
                })),
                customSections: (optimized as any).additional_sections || []
            };

            setResumeData(editable);
            setCvName(jobLabel ? `${editable.fullName} — ${jobLabel}` : `Optimized: ${editable.fullName}`);
            setSavedCvId(null);
            setResult(optimized);
            setResultInfo({ seconds: Math.max(1, Math.round((Date.now() - startedAt) / 1000)), cvId: selectedCvId, jobLabel });
            setAccepted({});
            setEditingKey(null);
            setShowAllRewrites(false);
            toast.success("Your CV is rewritten. Review the changes, then open the editor.", { id: loadingId });
            requestAnimationFrame(() => {
                if (window.innerWidth < 1024) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            });
        } catch (err: any) {
            toast.error(err.response?.data?.error || "Optimization failed.", { id: loadingId });
        } finally {
            setIsOptimizing(false);
        }
    };

    const addExperience = () => {
        if (!resumeData) return;
        setResumeData({
            ...resumeData,
            experience: [...resumeData.experience, { company: "New Company", title: "Job Title", duration: "Jan 2024 - Present", bullets: ["Key achievement..."] }]
        });
    };

    const moveItem = (arrayKey: 'experience' | 'customSections' | 'links' | 'skills', index: number, direction: 'up' | 'down') => {
        setResumeData(prev => {
            if (!prev) return null;
            const newArray = [...(prev[arrayKey] as any[])];
            const newIndex = direction === 'up' ? index - 1 : index + 1;
            if (newIndex < 0 || newIndex >= newArray.length) return prev;
            [newArray[index], newArray[newIndex]] = [newArray[newIndex], newArray[index]];
            return { ...prev, [arrayKey]: newArray };
        });
    };

    const moveBullet = (expIndex: number, bulletIndex: number, direction: 'up' | 'down') => {
        setResumeData(prev => {
            if (!prev) return null;
            const newExp = [...prev.experience];
            const bullets = [...newExp[expIndex].bullets];
            const newIndex = direction === 'up' ? bulletIndex - 1 : bulletIndex + 1;
            if (newIndex < 0 || newIndex >= bullets.length) return prev;
            [bullets[bulletIndex], bullets[newIndex]] = [bullets[newIndex], bullets[bulletIndex]];
            newExp[expIndex] = { ...newExp[expIndex], bullets };
            return { ...prev, experience: newExp };
        });
    };

    const addSkill = () => {
        if (!resumeData) return;
        setResumeData({ ...resumeData, skills: [...resumeData.skills, "New Skill"] });
    };

    const removeSkill = (index: number) => {
        if (!resumeData) return;
        const newSkills = [...resumeData.skills];
        newSkills.splice(index, 1);
        setResumeData({ ...resumeData, skills: newSkills });
    };

    const removeExperience = (index: number) => {
        if (!resumeData) return;
        const newExp = [...resumeData.experience];
        newExp.splice(index, 1);
        setResumeData({ ...resumeData, experience: newExp });
    };

    const addCustomSection = () => {
        if (!resumeData) return;
        setResumeData({ ...resumeData, customSections: [...resumeData.customSections, { title: "New Section", content: "Section content..." }] });
    };

    const removeCustomSection = (index: number) => {
        if (!resumeData) return;
        const newSections = [...resumeData.customSections];
        newSections.splice(index, 1);
        setResumeData({ ...resumeData, customSections: newSections });
    };

    const addLink = () => {
        if (!resumeData) return;
        setResumeData({ ...resumeData, links: [...resumeData.links, { label: "LinkedIn", value: "" }] });
    };

    const removeLink = (index: number) => {
        if (!resumeData) return;
        const newLinks = [...resumeData.links];
        newLinks.splice(index, 1);
        setResumeData({ ...resumeData, links: newLinks });
    };

    const addBullet = (expIndex: number) => {
        if (!resumeData) return;
        const newExp = [...resumeData.experience];
        newExp[expIndex].bullets.push("New bullet point...");
        setResumeData({ ...resumeData, experience: newExp });
    };

    const removeBullet = (expIndex: number, bulletIndex: number) => {
        if (!resumeData) return;
        const newExp = [...resumeData.experience];
        newExp[expIndex].bullets.splice(bulletIndex, 1);
        setResumeData({ ...resumeData, experience: newExp });
    };

    const downloadPDF = async () => {
        if (!resumeData || !resumeRef.current) return;
        const loadingId = toast.loading("Preparing high-quality selectable PDF...");

        try {
            const iframe = document.createElement('iframe');
            iframe.style.position = 'fixed';
            iframe.style.right = '0';
            iframe.style.bottom = '0';
            iframe.style.width = '0';
            iframe.style.height = '0';
            iframe.style.border = '0';
            iframe.style.visibility = 'hidden';
            document.body.appendChild(iframe);

            const doc = iframe.contentWindow?.document;
            if (!doc) throw new Error("Could not initialize print engine");

            const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
                .map(s => s.outerHTML).join('\n');

            const content = resumeRef.current.innerHTML;
            const resumeName = (resumeData.fullName || "Resume").replace(/\s+/g, '_');

            doc.open();
            doc.write(`
                <!DOCTYPE html>
                <html>
                    <head>
                        <title>${resumeName}_Resume</title>
                        ${styles}
                        <style>
                            @page { size: A4; margin: 20mm 15mm; }
                            body { margin: 0; padding: 0; background: white; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                            #print-container { width: 100%; }
                            #print-container > div { padding: 0 10mm !important; margin: 0 auto !important; width: 100% !important; min-height: auto !important; box-shadow: none !important; border: none !important; }
                            section { page-break-inside: auto !important; break-inside: auto !important; }
                            .group, li, h2, h3 { page-break-inside: avoid !important; break-inside: avoid !important; }
                            h2, h3 { break-after: avoid !important; page-break-after: avoid !important; }
                            :root { color-scheme: light !important; }
                            * { --color-zinc-900: #18181b !important; --color-blue-600: #2563eb !important; }
                        </style>
                    </head>
                    <body><div id="print-container">${content}</div></body>
                </html>
            `);
            doc.close();

            setTimeout(() => {
                iframe.contentWindow?.focus();
                iframe.contentWindow?.print();
                setTimeout(() => {
                    document.body.removeChild(iframe);
                    toast.success("CV Downloaded Successfully!", { id: loadingId, duration: 6000 });
                }, 1000);
            }, 500);
        } catch (err: any) {
            console.error("PDF generation failed:", err);
            toast.error("Format conversion failed.", { id: loadingId });
        }
    };

    const handleSave = async () => {
        if (!resumeData) return;
        setIsSaving(true);
        const loadingId = toast.loading(savedCvId ? "Updating resume..." : "Saving to dashboard...");
        try {
            const res = await api.post('/cv/save-optimized', {
                resume_data: resumeData,
                profile_name: cvName || `Optimized: ${resumeData.fullName}`,
                cv_id: savedCvId
            });
            if (res.data.profile?.id) setSavedCvId(res.data.profile.id);
            toast.success(savedCvId ? "Resume updated!" : "Resume saved successfully!", { id: loadingId });
            const cvListRes = await api.get('/cv');
            setCvs(cvListRes.data.cvs || []);
        } catch (err: any) {
            toast.error("Failed to save resume", { id: loadingId });
        } finally {
            setIsSaving(false);
        }
    };

    const docXProcessBold = (text: string) => {
        if (!text) return [];
        const parts = text.split(/(\*\*.*?\*\*)/g);
        return parts.map(part => {
            if (part?.startsWith('**') && part?.endsWith('**')) return new TextRun({ text: part.slice(2, -2), bold: true });
            return new TextRun(part || "");
        });
    };

    const downloadWord = async () => {
        if (!resumeData) return;
        const loadingId = toast.loading("Generating Microsoft Word file...");
        try {
            const doc = new Document({
                sections: [{
                    properties: {},
                    children: [
                        new Paragraph({ text: resumeData.fullName, heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
                        new Paragraph({ children: [new TextRun(`${resumeData.email} | ${resumeData.phone} | ${resumeData.location}`)], alignment: AlignmentType.CENTER }),
                        resumeData.jobTitle ? new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 100 }, children: [new TextRun({ text: resumeData.jobTitle.toUpperCase(), bold: true, color: "2563eb" })] }) : new Paragraph({ text: "" }),
                        new Paragraph({ text: "", spacing: { before: 200 } }),
                        new Paragraph({ text: "PROFESSIONAL SUMMARY", heading: HeadingLevel.HEADING_2, border: { bottom: { color: "666666", size: 1, space: 1, style: "single" } } }),
                        new Paragraph({ children: docXProcessBold(resumeData.summary), spacing: { before: 100 } }),
                        new Paragraph({ text: "", spacing: { before: 200 } }),
                        new Paragraph({ text: "CORE SKILLS", heading: HeadingLevel.HEADING_2 }),
                        new Paragraph({ text: resumeData.skills.join(", "), spacing: { before: 100 } }),
                        new Paragraph({ text: "", spacing: { before: 200 } }),
                        new Paragraph({ text: "WORK EXPERIENCE", heading: HeadingLevel.HEADING_2 }),
                        ...resumeData.experience.flatMap(exp => [
                            new Paragraph({ children: [new TextRun({ text: exp.company, bold: true }), new TextRun({ text: ` - ${exp.title}`, italics: true }), exp.duration ? new TextRun({ text: ` (${exp.duration})`, size: 18, color: "666666" }) : new TextRun({ text: "" })], spacing: { before: 150 } }),
                            ...exp.bullets.map(bullet => new Paragraph({ children: docXProcessBold(bullet), bullet: { level: 0 } }))
                        ]),
                        ...resumeData.customSections.flatMap(section => [
                            new Paragraph({ text: "", spacing: { before: 200 } }),
                            new Paragraph({ text: section.title.toUpperCase(), heading: HeadingLevel.HEADING_2, border: { bottom: { color: "666666", size: 1, space: 1, style: "single" } } }),
                            new Paragraph({ children: docXProcessBold(section.content), spacing: { before: 100 } }),
                        ])
                    ],
                }],
            });
            const blob = await Packer.toBlob(doc);
            saveAs(blob, `${resumeData.fullName.replace(/\s+/g, '_')}_Resume.docx`);
            toast.success("Word file downloaded!", { id: loadingId });
        } catch (err) {
            toast.error("Failed to generate Word file", { id: loadingId });
        }
    };

    // ---- Template Components ----

    const processBold = (text: string) => {
        if (!text) return "";
        const parts = text.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, i) => {
            if (part?.startsWith('**') && part?.endsWith('**')) return <span key={i} className="font-bold">{part.slice(2, -2)}</span>;
            return part;
        });
    };

    const RenderCustomContent = ({ content, itemClassName, listClassName, bulletPrefix }: {
        content: string, itemClassName?: string, listClassName?: string, bulletPrefix?: React.ReactNode
    }) => {
        const lines = content.split('\n').filter(line => line.trim() !== '');
        const isList = lines.some(line => /^[\s]*([\u2022\u25CF\-\+]|\*[\s]+)/.test(line));
        if (isList) {
            return (
                <ul className={cn("space-y-1.5", listClassName)}>
                    {lines.map((line, i) => {
                        const cleanLine = line.trim().replace(/^([\u2022\u25CF\-\+]|\*[\s]+)\s*/, '');
                        return (
                            <li key={i} className={cn("flex gap-2", itemClassName)}>
                                {bulletPrefix || <span className="shrink-0">•</span>}
                                <span>{processBold(cleanLine)}</span>
                            </li>
                        );
                    })}
                </ul>
            );
        }
        return <p className={cn("whitespace-pre-wrap", itemClassName)}>{processBold(content)}</p>;
    };

    const ClassicTemplate = ({ data }: { data: EditableResume }) => (
        <div className="bg-white p-16 min-h-280.75 w-198.5 mx-auto text-[#18181b] border border-[#e4e4e7]" style={{ fontFamily: 'serif', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
            <div className="text-center border-b-2 border-[#18181b] pb-6 mb-8">
                <h1 className="text-4xl font-bold uppercase tracking-widest">{data.fullName}</h1>
                {data.jobTitle && <p className="text-lg font-bold text-[#2563eb] mt-2 uppercase tracking-widest">{data.jobTitle}</p>}
                <div className="text-sm mt-3 text-[#52525b] font-sans flex flex-wrap justify-center gap-3">
                    <span>Email: <span className="lowercase">{data.email}</span></span><span>&bull;</span>
                    <span>Phone: {data.phone}</span><span>&bull;</span>
                    <span>Location: {data.location}</span>
                    {data.links.map((link, i) => (<Fragment key={i}><span>&bull;</span><span className="font-bold">{link.label}: <span className="lowercase">{link.value}</span></span></Fragment>))}
                </div>
            </div>
            <div className="space-y-10">
                <section>
                    <h2 className="text-sm font-bold uppercase tracking-widest border-b border-[#d4d4d8] pb-1 mb-3">Professional Summary</h2>
                    <p className="text-[14px] leading-relaxed text-[#3f3f46]">{processBold(data.summary)}</p>
                </section>
                <section>
                    <h2 className="text-sm font-bold uppercase tracking-widest border-b border-[#d4d4d8] pb-1 mb-3">Core Expertise</h2>
                    <div className="flex flex-wrap gap-x-4 gap-y-1">{data.skills.map((s, i) => <span key={i} className="text-[15px] font-semibold">{s}</span>)}</div>
                </section>
                <section>
                    <h2 className="text-sm font-bold uppercase tracking-widest border-b border-[#d4d4d8] pb-1 mb-4">Professional Experience</h2>
                    <div className="space-y-8">
                        {data.experience.map((exp, i) => (
                            <div key={i}>
                                <div className="flex justify-between items-baseline mb-2">
                                    <div><h3 className="font-bold text-base">{exp.company}</h3><span className="text-[13px] italic">{exp.title}</span></div>
                                    <span className="text-[11px] font-bold text-[#71717a] uppercase tracking-widest">{exp.duration}</span>
                                </div>
                                <ul className="list-disc ml-4 space-y-1.5">{exp.bullets.map((b, j) => <li key={j} className="text-[14px] text-[#3f3f46] leading-snug">{processBold(b)}</li>)}</ul>
                            </div>
                        ))}
                    </div>
                </section>
                {data.customSections?.map((section, idx) => (
                    <section key={idx}>
                        <h2 className="text-sm font-bold uppercase tracking-widest border-b border-[#d4d4d8] pb-1 mb-3">{section.title}</h2>
                        <RenderCustomContent content={section.content} itemClassName="text-[14px] text-[#3f3f46] leading-snug" />
                    </section>
                ))}
            </div>
        </div>
    );

    const ModernTemplate = ({ data }: { data: EditableResume }) => (
        <div className="bg-white p-16 min-h-280.75 w-198.5 mx-auto text-[#18181b] flex flex-col font-sans" style={{ boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
            <div className="border-b-2 border-[#18181b] pb-10 mb-12 flex justify-between items-end">
                <div>
                    <h1 className="text-5xl font-extrabold tracking-tighter text-[#18181b]">{data.fullName}</h1>
                    <p className="text-[#2563eb] font-black uppercase tracking-[0.2em] text-xs mt-3">{data.jobTitle || data.experience[0]?.title || "Professional"}</p>
                </div>
                <div className="text-right space-y-1.5 text-[#71717a] text-[10px] font-bold tracking-tight">
                    <div className="flex justify-end gap-2 items-center"><span className="text-[#a1a1aa] uppercase tracking-widest text-[9px]">Email:</span><span className="text-[#18181b] lowercase font-semibold">{data.email}</span></div>
                    <div className="flex justify-end gap-2 items-center"><span className="text-[#a1a1aa] uppercase tracking-widest text-[9px]">Phone:</span><span className="text-[#18181b] font-semibold">{data.phone}</span></div>
                    <div className="flex justify-end gap-2 items-center"><span className="text-[#a1a1aa] uppercase tracking-widest text-[9px]">Location:</span><span className="text-[#18181b] font-semibold">{data.location}</span></div>
                    {data.links.map((link, i) => (<div key={i} className="flex justify-end gap-2 items-center"><span className="text-[#a1a1aa] uppercase tracking-widest text-[9px]">{link.label}:</span><span className="text-[#18181b] lowercase font-semibold">{link.value}</span></div>))}
                </div>
            </div>
            <div className="grid grid-cols-12 gap-10">
                <div className="col-span-8 space-y-10">
                    <section>
                        <h2 className="text-xs font-black uppercase tracking-[0.2em] text-[#2563eb] mb-4">Profile</h2>
                        <p className="text-[14px] leading-relaxed text-[#52525b] font-medium">{processBold(data.summary)}</p>
                    </section>
                    <section>
                        <h2 className="text-xs font-black uppercase tracking-[0.2em] text-[#2563eb] mb-6">Experience</h2>
                        <div className="space-y-10">
                            {data.experience.map((exp, i) => (
                                <div key={i} className="relative pl-6 border-l border-[#f4f4f5]">
                                    <div className="absolute top-0 left-[-4.5px] h-2 w-2 rounded-full bg-[#2563eb]" />
                                    <h3 className="font-extrabold text-base tracking-tight">{exp.company}</h3>
                                    <div className="flex justify-between items-baseline mb-4">
                                        <p className="text-[13px] font-bold text-[#a1a1aa]">{exp.title}</p>
                                        <p className="text-[10px] font-black text-[#2563eb] uppercase tracking-widest">{exp.duration}</p>
                                    </div>
                                    <ul className="space-y-3">
                                        {exp.bullets.map((b, j) => (<li key={j} className="text-[13px] text-[#52525b] font-medium leading-relaxed flex gap-3"><span className="text-[#3b82f6] mt-1">&bull;</span><span>{processBold(b)}</span></li>))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </section>
                    {data.customSections?.map((section, idx) => (
                        <section key={idx} className="mt-10">
                            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-[#2563eb] mb-4">{section.title}</h2>
                            <RenderCustomContent content={section.content} itemClassName="text-[13px] text-[#52525b] font-medium leading-relaxed" bulletPrefix={<span className="text-[#3b82f6] mt-1 shrink-0">&bull;</span>} />
                        </section>
                    ))}
                </div>
                <div className="col-span-4 bg-[#fcfcfc] -my-12 p-10 pt-12 border-l border-[#f4f4f5]">
                    <section>
                        <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-[#a1a1aa] mb-12 border-b border-[#f4f4f5] pb-3">Expertise</h2>
                        <div className="space-y-5">
                            {data.skills.map((s, i) => (
                                <div key={i} className="flex items-center gap-4">
                                    <div className="h-1.5 w-1.5 rounded-full bg-[rgba(37,99,235,0.2)] flex items-center justify-center"><div className="h-0.5 w-0.5 rounded-full bg-[#2563eb]" /></div>
                                    <span className="text-[10px] font-bold text-[#52525b] uppercase tracking-widest leading-none">{s}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );

    const MinimalTemplate = ({ data }: { data: EditableResume }) => (
        <div className="bg-white p-16 min-h-280.75 w-198.5 mx-auto text-[#27272a] font-sans" style={{ boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
            <div className="mb-12">
                <h1 className="text-3xl font-light tracking-tighter text-[#18181b]">{data.fullName}</h1>
                {data.jobTitle && <p className="text-xs font-bold text-[#18181b] mt-2 uppercase tracking-[0.3em]">{data.jobTitle}</p>}
                <div className="flex flex-wrap gap-4 mt-3 text-[10px] font-medium text-[#71717a] tracking-widest">
                    <span>Email: <span className="lowercase">{data.email}</span></span><span>/</span>
                    <span>Phone: {data.phone}</span><span>/</span>
                    <span>Location: {data.location}</span>
                    {data.links.map((link, i) => (<Fragment key={i}><span>/</span><span>{link.label}: <span className="lowercase">{link.value}</span></span></Fragment>))}
                </div>
            </div>
            <div className="space-y-12">
                <section><p className="text-[15px] leading-relaxed text-[#52525b] lowercase first-letter:uppercase">{processBold(data.summary)}</p></section>
                <div className="space-y-10">
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#a1a1aa] border-b border-[#f4f4f5] pb-2">Experience</h2>
                    {data.experience.map((exp, i) => (
                        <div key={i} className="grid grid-cols-4 gap-8">
                            <div className="text-[10px] font-bold text-[#a1a1aa] uppercase pt-1">{exp.company}{exp.duration && <div className="mt-1 font-medium lowercase tracking-normal">{exp.duration}</div>}</div>
                            <div className="col-span-3 space-y-3">
                                <h3 className="text-[15px] font-bold text-[#18181b]">{exp.title}</h3>
                                <ul className="space-y-2">{exp.bullets.map((b, j) => (<li key={j} className="text-[13px] text-[#52525b] leading-relaxed">{processBold(b)}</li>))}</ul>
                            </div>
                        </div>
                    ))}
                </div>
                {data.customSections?.map((section, idx) => (
                    <div key={idx} className="space-y-6">
                        <h2 className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#a1a1aa] border-b border-[#f4f4f5] pb-2">{section.title}</h2>
                        <RenderCustomContent content={section.content} itemClassName="text-[13px] text-[#52525b] leading-relaxed" />
                    </div>
                ))}
            </div>
        </div>
    );

    const ExecutiveTemplate = ({ data }: { data: EditableResume }) => (
        <div className="bg-white p-16 min-h-280.75 w-198.5 mx-auto text-[#1c1917] font-sans" style={{ boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
            <div className="border-l-8 border-[#44403c] pl-8 mb-16">
                <h1 className="text-5xl font-black tracking-tight uppercase text-[#1c1917]">{data.fullName}</h1>
                <p className="text-sm font-bold text-[#78716c] mt-2 tracking-widest uppercase">{data.jobTitle || data.experience[0]?.title || "Executive"}</p>
                <div className="flex flex-wrap gap-6 mt-6 text-[11px] font-bold text-[#a8a29e]">
                    <span>Email: <span className="lowercase">{data.email}</span></span>
                    <span>Phone: {data.phone}</span><span>Location: {data.location}</span>
                    {data.links.map((link, i) => (<span key={i}>{link.label}: <span className="lowercase">{link.value}</span></span>))}
                </div>
            </div>
            <div className="grid grid-cols-12 gap-12">
                <div className="col-span-8 space-y-12">
                    <section>
                        <h2 className="text-xs font-black uppercase tracking-widest text-[#44403c] mb-6 border-b-2 border-[#e7e5e4] pb-2">Management Profile</h2>
                        <p className="text-[15px] leading-relaxed text-[#44403c] font-medium italic">"{processBold(data.summary)}"</p>
                    </section>
                    <section className="space-y-10">
                        <h2 className="text-xs font-black uppercase tracking-widest text-[#44403c] mb-6 border-b-2 border-[#e7e5e4] pb-2">Professional Career</h2>
                        {data.experience.map((exp, i) => (
                            <div key={i} className="space-y-3">
                                <div className="flex justify-between items-baseline">
                                    <div><h3 className="text-[16px] font-black text-[#1c1917]">{exp.company}</h3><p className="text-[11px] font-black text-[#78716c] uppercase">{exp.title}</p></div>
                                    <span className="text-[10px] font-black text-[#44403c] tracking-widest uppercase">{exp.duration}</span>
                                </div>
                                <ul className="list-square ml-4 space-y-2">{exp.bullets.map((b, j) => (<li key={j} className="text-[13px] text-[#44403c] leading-relaxed">{processBold(b)}</li>))}</ul>
                            </div>
                        ))}
                    </section>
                </div>
                <div className="col-span-4 space-y-12">
                    <section>
                        <h2 className="text-xs font-black uppercase tracking-widest text-[#44403c] mb-6 border-b-2 border-[#e7e5e4] pb-2">Core Assets</h2>
                        <div className="flex flex-col gap-3">
                            {data.skills.map((s, i) => (<div key={i} className="text-[12px] font-bold text-[#57534e] flex items-center gap-2"><div className="h-1 w-1 bg-[#44403c] rotate-45" />{s}</div>))}
                        </div>
                    </section>
                    {data.customSections?.map((section, idx) => (
                        <section key={idx}>
                            <h2 className="text-xs font-black uppercase tracking-widest text-[#44403c] mb-6 border-b-2 border-[#e7e5e4] pb-2">{section.title}</h2>
                            <RenderCustomContent content={section.content} itemClassName="text-[13px] text-[#44403c] leading-relaxed" bulletPrefix={<div className="h-1 w-1 bg-[#44403c] rotate-45 mt-1.5 shrink-0" />} />
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );

    const CreativeTemplate = ({ data }: { data: EditableResume }) => (
        <div className="creative-template-root bg-[#fafafa] min-h-280.75 w-198.5 mx-auto text-[#18181b] flex" style={{ boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
            <div className="w-1/3 bg-[#18181b] text-white p-12 flex flex-col justify-between">
                <div>
                    <div className="h-16 w-16 bg-[#3b82f6] rounded-full mb-8 flex items-center justify-center text-3xl font-black">{data.fullName.charAt(0)}</div>
                    <h1 className="text-3xl font-black leading-tight mb-4 uppercase">{data.fullName.split(' ').join('\n')}</h1>
                    <p className="text-[10px] font-bold text-[#3b82f6] uppercase tracking-[0.3em] mb-12">{data.jobTitle || data.experience[0]?.title || "Creative"}</p>
                    <div className="space-y-8">
                        <section>
                            <h2 className="text-[10px] font-black uppercase tracking-widest text-[#52525b] mb-4">Contact</h2>
                            <div className="space-y-2 text-[10px] font-medium text-[#a1a1aa]">
                                <p>Email: <span className="lowercase">{data.email}</span></p>
                                <p>Phone: {data.phone}</p><p>Location: {data.location}</p>
                                {data.links.map((link, i) => (<p key={i}>{link.label}: <span className="lowercase">{link.value}</span></p>))}
                            </div>
                        </section>
                        <section>
                            <h2 className="text-[10px] font-black uppercase tracking-widest text-[#52525b] mb-4">Expertise</h2>
                            <div className="flex flex-wrap gap-2">{data.skills.map((s, i) => (<span key={i} className="px-2 py-1 bg-[#27272a] rounded text-[9px] font-bold text-[#fafafa] border border-[#3f3f46]">{s}</span>))}</div>
                        </section>
                    </div>
                </div>
                <div className="text-[8px] font-bold text-[#52525b] uppercase tracking-tighter">Generated by CV Optimizer &bull; 2026</div>
            </div>
            <div className="flex-1 p-16 bg-white flex flex-col">
                <div className="space-y-16">
                    <section>
                        <h2 className="text-4xl font-black text-[#18181b] mb-6 tracking-tighter">Hello.</h2>
                        <p className="text-[15px] border-l-4 border-[#3b82f6] pl-6 leading-relaxed font-medium text-[#3f3f46] italic">{processBold(data.summary)}</p>
                    </section>
                    <section>
                        <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-[#3b82f6] mb-8">Work History</h2>
                        <div className="space-y-10">
                            {data.experience.map((exp, i) => (
                                <div key={i} className="group">
                                    <div className="flex justify-between items-baseline mb-1">
                                        <h3 className="text-lg font-black group-hover:text-[#3b82f6] transition-colors">{exp.company}</h3>
                                        <span className="text-[10px] font-black text-[#3b82f6] uppercase tracking-widest">{exp.duration}</span>
                                    </div>
                                    <p className="text-[11px] font-bold text-[#52525b] uppercase tracking-widest mb-4">{exp.title}</p>
                                    <ul className="space-y-2 pl-2">{exp.bullets.map((b, j) => (<li key={j} className="text-[13px] text-[#52525b] font-medium leading-relaxed">&rarr; {processBold(b)}</li>))}</ul>
                                </div>
                            ))}
                        </div>
                    </section>
                    {data.customSections?.map((section, idx) => (
                        <section key={idx}>
                            <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-[#3b82f6] mb-4">{section.title}</h2>
                            <RenderCustomContent content={section.content} itemClassName="text-[13px] text-[#52525b] font-medium leading-relaxed" bulletPrefix={<span className="shrink-0">&rarr;</span>} />
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );

    const renderTemplate = (data: EditableResume) => (
        <>
            {selectedTemplate === 'modern' && <ModernTemplate data={data} />}
            {selectedTemplate === 'classic' && <ClassicTemplate data={data} />}
            {selectedTemplate === 'creative' && <CreativeTemplate data={data} />}
            {selectedTemplate === 'minimal' && <MinimalTemplate data={data} />}
            {selectedTemplate === 'executive' && <ExecutiveTemplate data={data} />}
        </>
    );

    // What changed: keyword coverage before and after, and each rewritten bullet next to the closest original line.
    const analysis = useMemo(() => {
        if (!result || !resumeData) return null;
        const source = cvs.find((c) => c.id === resultInfo?.cvId);
        const parsed = source?.parsed_data || {};
        const beforeText = collectText(parsed);
        const afterText = collectText(resumeData);

        const keywords = Array.from(
            new Map(
                (result.key_skills_to_highlight ?? [])
                    .map((k) => String(k ?? "").trim())
                    .filter(Boolean)
                    .map((k) => [k.toLowerCase(), k] as const)
            ).values()
        );
        const pct = (n: number) => (keywords.length ? Math.round((n / keywords.length) * 100) : null);
        const before = pct(keywords.filter((k) => hasKeyword(beforeText, k)).length);
        const after = pct(keywords.filter((k) => hasKeyword(afterText, k)).length);
        const added = keywords.filter((k) => !hasKeyword(beforeText, k) && hasKeyword(afterText, k));

        const originals: any[] = Array.isArray(parsed.work_experience) ? parsed.work_experience : [];
        const rewrites: Rewrite[] = [];
        (result.experience_optimization ?? []).forEach((exp, i) => {
            const company = String(exp?.company ?? "");
            const match =
                originals.find((o) => String(o?.company ?? "").trim().toLowerCase() === company.trim().toLowerCase()) ?? originals[i];
            const lines = Array.isArray(match?.description) ? match.description.flatMap(splitLines) : splitLines(match?.description);
            const bullets = (exp?.tailored_bullets ?? []).map((b) => String(b ?? ""));
            // Pair each rewrite with the most similar original line, using every original line once.
            const pairs: { j: number; line: string; score: number }[] = [];
            bullets.forEach((bullet, j) => lines.forEach((line: string) => pairs.push({ j, line, score: overlap(line, bullet) })));
            pairs.sort((a, b) => b.score - a.score);
            const beforeOf = new Map<number, string>();
            const usedLines = new Set<string>();
            for (const p of pairs) {
                if (p.score < 0.12) break;
                if (beforeOf.has(p.j) || usedLines.has(p.line)) continue;
                if (p.line.trim() === bullets[p.j].trim()) continue;
                beforeOf.set(p.j, p.line);
                usedLines.add(p.line);
            }
            bullets.forEach((_, j) => {
                rewrites.push({ key: `${i}-${j}`, exp: i, bullet: j, company, before: beforeOf.get(j) ?? null });
            });
        });
        rewrites.sort((a, b) => Number(!!b.before) - Number(!!a.before));
        return { keywords, before, after, added, rewrites };
    }, [result, resumeData, cvs, resultInfo]);

    const setBullet = (exp: number, bullet: number, text: string) =>
        setResumeData((prev) =>
            prev
                ? {
                      ...prev,
                      experience: prev.experience.map((ex, i) =>
                          i === exp ? { ...ex, bullets: ex.bullets.map((b, j) => (j === bullet ? text : b)) } : ex
                      ),
                  }
                : prev
        );

    // ---- Editor View ----
    if (isEditing && resumeData) {
        const setField = (field: 'fullName' | 'email' | 'phone' | 'jobTitle' | 'location' | 'summary', value: string) =>
            setResumeData((prev) => (prev ? { ...prev, [field]: value } : null));

        return (
            <div className="fixed inset-0 z-40 flex flex-col bg-canvas lg:left-[248px]">
                {/* Top bar */}
                <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-white px-4 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            onClick={() => setIsEditing(false)}
                            aria-label="Back"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-line text-ink-2 transition-colors hover:bg-soft"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <div className="hidden min-w-0 sm:block">
                            <p className="text-[15px] font-semibold leading-5 text-ink">Resume Architect</p>
                            <p className="truncate text-xs leading-4 text-ink-3">{cvName || "Untitled"}</p>
                        </div>
                    </div>

                    <Segmented
                        className="hidden md:inline-flex"
                        value={selectedTemplate}
                        onChange={setSelectedTemplate}
                        options={TEMPLATES.map((t) => ({ value: t, label: t[0].toUpperCase() + t.slice(1) }))}
                    />

                    <div className="flex items-center gap-2">
                        <Button size="sm" icon={FileJson} onClick={downloadWord} className="hidden sm:inline-flex">
                            Word
                        </Button>
                        <Button size="sm" icon={Download} onClick={downloadPDF} className="hidden sm:inline-flex">
                            PDF
                        </Button>
                        <Button size="sm" variant="primary" icon={Save} loading={isSaving} onClick={handleSave}>
                            Save
                        </Button>
                    </div>
                </div>

                <div className="flex flex-1 overflow-hidden">
                    {/* Left panel: editing controls */}
                    <div className="w-full shrink-0 overflow-y-auto border-r border-line bg-white md:w-[400px]">
                        <div className="space-y-7 p-6">
                            <section className="space-y-2.5 md:hidden">
                                <label className={editorLabel}>Template</label>
                                <Segmented
                                    full
                                    value={selectedTemplate}
                                    onChange={setSelectedTemplate}
                                    options={TEMPLATES.map((t) => ({ value: t, label: t[0].toUpperCase() + t.slice(1) }))}
                                    className="flex-wrap"
                                />
                            </section>

                            <section className="space-y-2.5">
                                <label className={editorLabel}>Resume name</label>
                                <input value={cvName} onChange={(e) => setCvName(e.target.value)} className={editorInput} placeholder="e.g. Senior Backend Engineer — Paystack" />
                            </section>

                            <section className="space-y-2.5">
                                <label className={editorLabel}>Personal info</label>
                                <div className="space-y-2">
                                    <input value={resumeData.fullName} onChange={(e) => setField('fullName', e.target.value)} className={editorInput} placeholder="Full name" />
                                    <div className="grid grid-cols-2 gap-2">
                                        <input value={resumeData.email} onChange={(e) => setField('email', e.target.value)} className={editorInput} placeholder="Email" />
                                        <input value={resumeData.phone} onChange={(e) => setField('phone', e.target.value)} className={editorInput} placeholder="Phone" />
                                    </div>
                                    <input value={resumeData.jobTitle} onChange={(e) => setField('jobTitle', e.target.value)} className={editorInput} placeholder="Headline, e.g. Senior Backend Engineer" />
                                    <input value={resumeData.location} onChange={(e) => setField('location', e.target.value)} className={editorInput} placeholder="Location" />
                                    {resumeData.links.map((link, i) => (
                                        <div key={i} className="flex items-center gap-2">
                                            <input value={link.label} onChange={(e) => setResumeData((prev) => prev ? ({ ...prev, links: prev.links.map((l, idx) => idx === i ? { ...l, label: e.target.value } : l) }) : null)} className={cn(editorInput, "w-1/3")} placeholder="Label" />
                                            <input value={link.value} onChange={(e) => setResumeData((prev) => prev ? ({ ...prev, links: prev.links.map((l, idx) => idx === i ? { ...l, value: e.target.value } : l) }) : null)} className={cn(editorInput, "flex-1")} placeholder="Link" />
                                            <button onClick={() => removeLink(i)} aria-label="Remove link" className="shrink-0 rounded-lg p-2 text-ink-4 transition-colors hover:bg-danger-bg hover:text-danger"><X className="h-3.5 w-3.5" /></button>
                                        </div>
                                    ))}
                                    <button onClick={addLink} className={dashedAdd}><Plus className="h-3.5 w-3.5" /> Add link</button>
                                </div>
                            </section>

                            <section className="space-y-2.5">
                                <label className={editorLabel}>Summary</label>
                                <textarea value={resumeData.summary} onChange={(e) => setField('summary', e.target.value)} className={cn(editorInput, "h-32 resize-none leading-5")} />
                            </section>

                            <section className="space-y-2.5">
                                <label className={editorLabel}>Skills</label>
                                <div className="flex flex-wrap gap-2">
                                    {resumeData.skills.map((skill, i) => (
                                        <div key={i} className="flex items-center gap-1 rounded-full border border-line bg-soft py-1 pl-3 pr-1.5">
                                            <input value={skill} onChange={(e) => setResumeData((prev) => prev ? ({ ...prev, skills: prev.skills.map((s, idx) => idx === i ? e.target.value : s) }) : null)} size={Math.max(4, skill.length)} className="bg-transparent text-xs font-medium text-ink-2 outline-none" />
                                            <button onClick={() => removeSkill(i)} aria-label="Remove skill" className="rounded-full p-0.5 text-ink-4 transition-colors hover:text-danger"><X className="h-3 w-3" /></button>
                                        </div>
                                    ))}
                                    <button onClick={addSkill} className="flex items-center gap-1 rounded-full border border-dashed border-line-strong px-3 py-1 text-xs font-medium text-ink-3 transition-colors hover:border-brand hover:text-brand">
                                        <Plus className="h-3 w-3" /> Add
                                    </button>
                                </div>
                            </section>

                            <section className="space-y-2.5">
                                <label className={editorLabel}>Experience</label>
                                <div className="space-y-3">
                                    {resumeData.experience.map((exp, i) => (
                                        <div key={i} className="space-y-3 rounded-xl border border-line bg-soft/60 p-3.5">
                                            <div className="flex items-center gap-2">
                                                <div className="flex flex-col">
                                                    <button onClick={() => moveItem('experience', i, 'up')} disabled={i === 0} aria-label="Move up" className="p-0.5 text-ink-4 transition-colors hover:text-brand disabled:opacity-0"><ChevronUp className="h-3.5 w-3.5" /></button>
                                                    <button onClick={() => moveItem('experience', i, 'down')} disabled={i === resumeData.experience.length - 1} aria-label="Move down" className="p-0.5 text-ink-4 transition-colors hover:text-brand disabled:opacity-0"><ChevronDown className="h-3.5 w-3.5" /></button>
                                                </div>
                                                <input value={exp.company} onChange={(e) => setResumeData((prev) => prev ? ({ ...prev, experience: prev.experience.map((ex, idx) => idx === i ? { ...ex, company: e.target.value } : ex) }) : null)} className="flex-1 bg-transparent text-sm font-semibold text-ink outline-none" placeholder="Company" />
                                                <button onClick={() => removeExperience(i)} aria-label="Remove role" className="rounded-lg p-1.5 text-ink-4 transition-colors hover:bg-danger-bg hover:text-danger"><Trash2 className="h-3.5 w-3.5" /></button>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <input value={exp.title} onChange={(e) => setResumeData((prev) => prev ? ({ ...prev, experience: prev.experience.map((ex, idx) => idx === i ? { ...ex, title: e.target.value } : ex) }) : null)} className={editorInput} placeholder="Role" />
                                                <input value={exp.duration} onChange={(e) => setResumeData((prev) => prev ? ({ ...prev, experience: prev.experience.map((ex, idx) => idx === i ? { ...ex, duration: e.target.value } : ex) }) : null)} className={editorInput} placeholder="Dates" />
                                            </div>
                                            <div className="space-y-2 border-t border-line pt-3">
                                                {exp.bullets.map((b, j) => (
                                                    <div key={j} className="group flex items-start gap-1.5">
                                                        <div className="mt-1 flex shrink-0 flex-col">
                                                            <button onClick={() => moveBullet(i, j, 'up')} disabled={j === 0} aria-label="Move up" className="p-0.5 text-ink-4 transition-colors hover:text-brand disabled:opacity-0"><ChevronUp className="h-3 w-3" /></button>
                                                            <button onClick={() => moveBullet(i, j, 'down')} disabled={j === exp.bullets.length - 1} aria-label="Move down" className="p-0.5 text-ink-4 transition-colors hover:text-brand disabled:opacity-0"><ChevronDown className="h-3 w-3" /></button>
                                                        </div>
                                                        <textarea value={b} onChange={(e) => setBullet(i, j, e.target.value)} className={cn(editorInput, "min-h-[56px] resize-none py-2 text-xs leading-[18px]")} />
                                                        <button onClick={() => removeBullet(i, j)} aria-label="Remove bullet" className="shrink-0 rounded-lg p-1 text-ink-4 opacity-0 transition-all hover:text-danger group-hover:opacity-100"><X className="h-3 w-3" /></button>
                                                    </div>
                                                ))}
                                                <button onClick={() => addBullet(i)} className={dashedAdd}><Plus className="h-3 w-3" /> Add bullet</button>
                                            </div>
                                        </div>
                                    ))}
                                    <button onClick={addExperience} className={cn(dashedAdd, "py-2.5")}><Plus className="h-3.5 w-3.5" /> Add role</button>
                                </div>
                            </section>

                            <section className="space-y-2.5">
                                <label className={editorLabel}>More sections</label>
                                <div className="space-y-3">
                                    {resumeData.customSections.map((sec, i) => (
                                        <div key={i} className="space-y-3 rounded-xl border border-line bg-soft/60 p-3.5">
                                            <div className="flex items-center gap-2">
                                                <div className="flex flex-col">
                                                    <button onClick={() => moveItem('customSections', i, 'up')} disabled={i === 0} aria-label="Move up" className="p-0.5 text-ink-4 transition-colors hover:text-brand disabled:opacity-0"><ChevronUp className="h-3.5 w-3.5" /></button>
                                                    <button onClick={() => moveItem('customSections', i, 'down')} disabled={i === resumeData.customSections.length - 1} aria-label="Move down" className="p-0.5 text-ink-4 transition-colors hover:text-brand disabled:opacity-0"><ChevronDown className="h-3.5 w-3.5" /></button>
                                                </div>
                                                <input value={sec.title} onChange={(e) => setResumeData((prev) => prev ? ({ ...prev, customSections: prev.customSections.map((s, idx) => idx === i ? { ...s, title: e.target.value } : s) }) : null)} className="flex-1 bg-transparent text-sm font-semibold text-ink outline-none" placeholder="Section title" />
                                                <button onClick={() => removeCustomSection(i)} aria-label="Remove section" className="rounded-lg p-1.5 text-ink-4 transition-colors hover:bg-danger-bg hover:text-danger"><Trash2 className="h-3.5 w-3.5" /></button>
                                            </div>
                                            <textarea value={sec.content} onChange={(e) => setResumeData((prev) => prev ? ({ ...prev, customSections: prev.customSections.map((s, idx) => idx === i ? { ...s, content: e.target.value } : s) }) : null)} className={cn(editorInput, "min-h-20 resize-none text-xs leading-[18px]")} placeholder="Write this section..." />
                                        </div>
                                    ))}
                                    <button onClick={addCustomSection} className={cn(dashedAdd, "py-2.5")}><Plus className="h-3.5 w-3.5" /> Add section</button>
                                </div>
                            </section>

                            <div className="flex gap-2 pt-1 sm:hidden">
                                <Button icon={FileJson} onClick={downloadWord} className="flex-1">Word</Button>
                                <Button icon={Download} onClick={downloadPDF} className="flex-1">PDF</Button>
                            </div>
                        </div>
                    </div>

                    {/* Right panel: live preview */}
                    <div className="hidden flex-1 items-start justify-center overflow-y-auto bg-soft px-6 py-10 md:flex">
                        <div ref={resumeRef} className="origin-top scale-[0.62] transition-all duration-300 xl:scale-[0.8] 2xl:scale-100">
                            {renderTemplate(resumeData)}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ---- Landing View ----
    const sourceCv = cvs.find((c) => c.id === resultInfo?.cvId);
    const visibleRewrites = analysis ? (showAllRewrites ? analysis.rewrites : analysis.rewrites.slice(0, 3)) : [];

    return (
        <div className="w-full space-y-6 pb-12">
            <PageHead
                eyebrow={<Chip tone="blue" icon={Sparkles}>AI-powered</Chip>}
                title="Resume Architect"
                subtitle="Paste a job description and AI rewrites your CV to match it — then edit and download."
                actions={
                    <HistoryMenu
                        title="Your resumes"
                        note="Open one in the editor to change or download it."
                        empty="No resumes yet."
                        items={cvs.map((cv) => ({ id: String(cv.id), title: cvTitle(cv), meta: cvMeta(cv) }))}
                        onOpen={(id) => {
                            const cv = cvs.find((c) => String(c.id) === id);
                            if (cv) loadExistingIntoEditor(cv);
                        }}
                    />
                }
            />

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,0.76fr)_minmax(0,1fr)]">
                {/* Left: the two steps */}
                <div className="space-y-4">
                    <StepCard n={1} title="Select a resume" subtitle="From your profile">
                        {cvsLoading ? (
                            <div className="space-y-2.5">
                                {[0, 1].map((i) => <div key={i} className="h-[67px] animate-pulse rounded-xl bg-soft" />)}
                            </div>
                        ) : cvs.length === 0 ? (
                            <EmptyState
                                icon={FileText}
                                title="No resumes yet"
                                body="Upload your CV in Profile first, then come back to tailor it."
                                action={<Button variant="primary" href="/dashboard/profile">Go to Profile</Button>}
                                className="py-6"
                            />
                        ) : (
                            <div role="radiogroup" aria-label="Resume" className="max-h-[310px] space-y-2.5 overflow-y-auto">
                                {cvs.map((cv) => (
                                    <FileOption
                                        key={cv.id}
                                        icon={FileText}
                                        selected={selectedCvId === cv.id}
                                        onClick={() => setSelectedCvId(cv.id)}
                                        title={cvTitle(cv)}
                                        meta={cvMeta(cv)}
                                        action={
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setPreviewCv(cv);
                                                }}
                                                aria-label="Preview resume"
                                                title="Preview resume"
                                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-4 transition-colors hover:bg-white hover:text-brand"
                                            >
                                                <Eye className="h-4 w-4" />
                                            </button>
                                        }
                                    />
                                ))}
                            </div>
                        )}
                    </StepCard>

                    <StepCard n={2} title="Paste the job description" subtitle={jobLabel ? `For ${jobLabel}` : "The more detail, the better the match"}>
                        <div className="rounded-xl border border-line bg-soft transition-colors focus-within:border-brand focus-within:bg-white focus-within:ring-4 focus-within:ring-brand/10">
                            <textarea
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value.slice(0, JD_MAX))}
                                placeholder="Paste the full job description here: responsibilities, requirements, tools and nice-to-haves."
                                className="block h-[200px] w-full resize-none bg-transparent px-4 pt-4 text-sm leading-[22px] text-ink-2 outline-none placeholder:text-ink-4"
                            />
                            <div className="px-4 pb-3 pt-2 text-right font-mono text-xs text-ink-4">
                                {jobDescription.length.toLocaleString()} / {JD_MAX.toLocaleString()}
                            </div>
                        </div>
                    </StepCard>

                    <Button
                        variant="primary"
                        size="lg"
                        icon={Sparkles}
                        loading={isOptimizing}
                        onClick={handleOptimize}
                        disabled={!jobDescription.trim() || !selectedCvId}
                        className="w-full"
                    >
                        {isOptimizing ? "Rewriting your CV..." : result ? "Optimize again" : "Optimize my CV"}
                    </Button>
                </div>

                {/* Right: the result */}
                <div ref={resultRef} className="scroll-mt-6">
                    <Card className="space-y-5 p-6">
                        <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                                <h3 className="text-base font-semibold leading-[22px] tracking-[-0.01em] text-ink">Optimisation result</h3>
                                <p className="mt-0.5 truncate text-[13px] leading-[18px] text-ink-3">
                                    {result && resultInfo
                                        ? resultInfo.jobLabel || `Tailored from ${cvTitle(sourceCv)}`
                                        : "Shows up here once you optimize"}
                                </p>
                            </div>
                            {result && resultInfo && (
                                <Chip tone="green" dot>
                                    Done in {resultInfo.seconds} {resultInfo.seconds === 1 ? "second" : "seconds"}
                                </Chip>
                            )}
                        </div>

                        {isOptimizing ? (
                            <div className="flex flex-col items-center rounded-xl border border-dashed border-line-strong px-6 py-14 text-center">
                                <Loader2 className="h-6 w-6 animate-spin text-brand" />
                                <div className="mt-4 text-[15px] font-semibold text-ink">Rewriting your CV for this role</div>
                                <p className="mt-1.5 max-w-sm text-[13px] leading-5 text-ink-3">
                                    Matching keywords, tightening bullets and adding measurable impact. This usually takes 10 to 30 seconds.
                                </p>
                            </div>
                        ) : !result || !analysis ? (
                            <div className="rounded-xl border border-dashed border-line-strong px-6 py-10">
                                <div className="mx-auto flex max-w-sm flex-col items-center text-center">
                                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand">
                                        <Sparkles className="h-5 w-5" />
                                    </span>
                                    <div className="mt-3.5 text-[15px] font-semibold text-ink">Your tailored CV shows up here</div>
                                    <p className="mt-1.5 text-[13px] leading-5 text-ink-3">
                                        Pick a resume, paste the job description and optimize. You review every change before you download.
                                    </p>
                                </div>
                                <div className="mx-auto mt-6 max-w-sm space-y-2.5">
                                    {[
                                        { icon: BrainCircuit, text: "Rewrites your bullets for this exact role" },
                                        { icon: Palette, text: "5 professional templates to choose from" },
                                        { icon: Download, text: "Download as PDF or Word" },
                                    ].map(({ icon: Icon, text }) => (
                                        <div key={text} className="flex items-center gap-2.5">
                                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-soft text-ink-3">
                                                <Icon className="h-3.5 w-3.5" />
                                            </span>
                                            <span className="text-[13px] text-ink-2">{text}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <>
                                {analysis.before != null && analysis.after != null && (
                                    <div className="space-y-2">
                                        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                                            <div className="space-y-1 rounded-xl bg-soft px-[18px] py-4">
                                                <div className="text-[13px] leading-[18px] text-ink-3">Before</div>
                                                <div className="text-[34px] font-medium leading-10 tracking-[-0.025em] text-ink-3">{analysis.before}%</div>
                                            </div>
                                            <ArrowRight className="h-5 w-5 text-ink-4" />
                                            <div className="space-y-1 rounded-xl bg-brand-50 px-[18px] py-4">
                                                <div className="text-[13px] leading-[18px] text-ink-3">After</div>
                                                <div className="text-[34px] font-medium leading-10 tracking-[-0.025em] text-brand">{analysis.after}%</div>
                                            </div>
                                        </div>
                                        <p className="text-xs leading-4 text-ink-4">
                                            Keyword coverage: how many of the role&apos;s {analysis.keywords.length} key skills appear in your CV.
                                        </p>
                                    </div>
                                )}

                                {analysis.keywords.length > 0 && (
                                    <div className="space-y-2.5">
                                        <SectionLabel dot="bg-ok-dot">{analysis.added.length ? "Keywords added" : "Key skills highlighted"}</SectionLabel>
                                        <div className="flex flex-wrap gap-2">
                                            {(analysis.added.length ? analysis.added : analysis.keywords).slice(0, 10).map((k) => (
                                                <Chip key={k} tone="green" icon={Check} className="px-2.5 py-[5px] text-[13px]">
                                                    {k}
                                                </Chip>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {analysis.rewrites.length > 0 && (
                                    <div className="space-y-2.5">
                                        <SectionLabel>Suggested rewrites · {analysis.rewrites.length}</SectionLabel>
                                        {visibleRewrites.map((rw) => {
                                            const current = resumeData?.experience[rw.exp]?.bullets[rw.bullet];
                                            if (current == null) return null;
                                            const aiText = result.experience_optimization?.[rw.exp]?.tailored_bullets?.[rw.bullet] ?? current;
                                            const kept = rw.before != null && current === rw.before;
                                            const isAccepted = !!accepted[rw.key];
                                            const isEditingThis = editingKey === rw.key;
                                            return (
                                                <div key={rw.key} className="space-y-2 rounded-xl border border-line p-4">
                                                    {rw.before && !kept && (
                                                        <p className="text-sm leading-[21px] text-ink-4 line-through decoration-ink-4/60">{rw.before}</p>
                                                    )}
                                                    {isEditingThis ? (
                                                        <textarea
                                                            autoFocus
                                                            value={current}
                                                            onChange={(e) => setBullet(rw.exp, rw.bullet, e.target.value)}
                                                            className={cn(editorInput, "min-h-[72px] resize-none text-sm leading-[21px]")}
                                                        />
                                                    ) : (
                                                        <p className={cn("text-sm leading-[21px]", kept ? "text-ink-3" : "font-medium text-ink")}>{current}</p>
                                                    )}
                                                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                                        {isEditingThis ? (
                                                            <Button size="sm" variant="dark" icon={Check} onClick={() => setEditingKey(null)} className="rounded-[10px]">
                                                                Done
                                                            </Button>
                                                        ) : kept ? (
                                                            <>
                                                                <span className="text-xs text-ink-3">Keeping your original line</span>
                                                                <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => setBullet(rw.exp, rw.bullet, aiText)}>
                                                                    Use rewrite
                                                                </Button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                {isAccepted ? (
                                                                    <Chip tone="green" icon={Check} className="px-2.5 py-[7px] text-[13px]">Accepted</Chip>
                                                                ) : (
                                                                    <Button size="sm" variant="dark" icon={Check} onClick={() => setAccepted((a) => ({ ...a, [rw.key]: true }))} className="rounded-[10px]">
                                                                        Accept
                                                                    </Button>
                                                                )}
                                                                <Button size="sm" onClick={() => setEditingKey(rw.key)} className="rounded-[10px]">
                                                                    Edit
                                                                </Button>
                                                                {rw.before && (
                                                                    <Button size="sm" variant="ghost" onClick={() => setBullet(rw.exp, rw.bullet, rw.before!)}>
                                                                        Keep original
                                                                    </Button>
                                                                )}
                                                            </>
                                                        )}
                                                        <span className="ml-auto truncate text-xs text-ink-4">{rw.company}</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {analysis.rewrites.length > 3 && (
                                            <button
                                                onClick={() => setShowAllRewrites((v) => !v)}
                                                className="text-[13px] font-medium text-brand transition-colors hover:text-brand-deep"
                                            >
                                                {showAllRewrites ? "Show fewer" : `Show all ${analysis.rewrites.length} rewrites`}
                                            </button>
                                        )}
                                    </div>
                                )}

                                {result.strategic_advice && (
                                    <div className="space-y-2.5">
                                        <SectionLabel dot="bg-warn-dot">Hiring manager&apos;s advice</SectionLabel>
                                        <p className="rounded-xl bg-soft p-4 text-[13px] leading-5 text-ink-2">{result.strategic_advice}</p>
                                    </div>
                                )}

                                <div className="flex flex-wrap gap-2.5 pt-1">
                                    <Button variant="primary" icon={PenLine} onClick={() => setIsEditing(true)}>
                                        Open in editor
                                    </Button>
                                    <Button icon={Download} onClick={downloadPDF}>
                                        Download PDF
                                    </Button>
                                    <Button onClick={downloadWord}>Word</Button>
                                </div>
                            </>
                        )}
                    </Card>
                </div>
            </div>

            {/* An off-screen copy of the resume, so PDF download works from this view too. */}
            {resumeData && (
                <div aria-hidden className="pointer-events-none fixed left-[-10000px] top-0">
                    <div ref={resumeRef}>{renderTemplate(resumeData)}</div>
                </div>
            )}

            <CVPreviewModal cv={previewCv} onClose={() => setPreviewCv(null)} />
        </div>
    );
}
