"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { CvDocument } from "@/app/lib/cv";
import { downloadCvPdf, downloadCvWord } from "@/app/lib/cvExport";
import { TEMPLATES, TEMPLATE_IDS, type TemplateId } from "@/app/lib/cvTemplates";
import { cn } from "@/app/lib/utils";
import { Button } from "@/components/dashboard/ui";

const TEMPLATE_KEY = "offerra-cv-template";

/** The template someone last picked, kept in this browser. */
export function useTemplate() {
    const [template, setTemplate] = useState<TemplateId>("modern");
    useEffect(() => {
        try {
            const saved = localStorage.getItem(TEMPLATE_KEY) as TemplateId | null;
            if (saved && saved in TEMPLATES) setTemplate(saved);
        } catch {
            /* storage blocked: Modern is fine */
        }
    }, []);
    const choose = (id: TemplateId) => {
        setTemplate(id);
        try {
            localStorage.setItem(TEMPLATE_KEY, id);
        } catch {
            /* same */
        }
    };
    return [template, choose] as const;
}

function Thumb({ id }: { id: TemplateId }) {
    const t = TEMPLATES[id];
    return (
        <span aria-hidden className={cn("flex h-[74px] w-full flex-col gap-1 rounded-lg border border-line-strong bg-white p-2.5", t.centered && "items-center")}>
            <span className={cn("rounded-full", id === "compact" ? "h-1 w-2/5" : "h-1.5 w-1/2", t.id === "modern" ? "bg-brand-deep" : "bg-ink")} />
            <span className="mb-0.5 h-[2px] w-2/3 rounded-full bg-line-strong" />
            {Array.from({ length: id === "compact" ? 7 : 5 }, (_, i) => (
                <span key={i} className={cn("h-[2px] rounded-full bg-line-strong", i % 3 === 2 ? "w-3/5 self-start" : "w-full")} />
            ))}
        </span>
    );
}

export function DownloadMenu({ cv, suffix, template, onTemplate, variant = "secondary" }: { cv: CvDocument; suffix?: string; template: TemplateId; onTemplate: (id: TemplateId) => void; variant?: "primary" | "secondary" }) {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState<"pdf" | "word" | null>(null);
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

    const get = async (kind: "pdf" | "word") => {
        setBusy(kind);
        try {
            await (kind === "pdf" ? downloadCvPdf(cv, template, suffix) : downloadCvWord(cv, template, suffix));
            setOpen(false);
        } catch (err) {
            console.error(err);
            toast.error("The file didn’t come together. Try again.");
        } finally {
            setBusy(null);
        }
    };

    return (
        <div ref={ref} className="relative">
            <Button variant={variant} icon={Download} iconRight={ChevronDown} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}>
                Download
            </Button>
            {open && (
                <div role="dialog" aria-label="Download this CV" className="absolute right-0 top-full z-40 mt-2 w-[340px] max-w-[calc(100vw-32px)] rounded-[20px] border border-line-strong bg-white p-4">
                    <p className="text-[15px] font-medium text-ink">Layout</p>
                    <div role="radiogroup" className="mt-2.5 grid grid-cols-3 gap-2.5">
                        {TEMPLATE_IDS.map((id) => (
                            <button key={id} role="radio" aria-checked={template === id} onClick={() => onTemplate(id)} className="group text-left outline-none">
                                <span className={cn("block rounded-xl p-1 transition-colors", template === id ? "bg-brand" : "bg-transparent group-hover:bg-soft group-focus-visible:bg-brand-100")}>
                                    <Thumb id={id} />
                                </span>
                                <span className="mt-1 flex items-center justify-center gap-1 text-sm font-medium text-ink">
                                    {template === id && <Check className="h-3.5 w-3.5 text-brand" />}
                                    {TEMPLATES[id].name}
                                </span>
                            </button>
                        ))}
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                        <Button variant="primary" loading={busy === "pdf"} disabled={busy !== null} onClick={() => get("pdf")}>
                            PDF
                        </Button>
                        <Button loading={busy === "word"} disabled={busy !== null} onClick={() => get("word")}>
                            Word
                        </Button>
                    </div>
                    <p className="mt-3 text-sm leading-5 text-ink-3">One column of real text, so application systems read it correctly.</p>
                </div>
            )}
            {busy && !open && <Loader2 className="absolute -left-7 top-3 h-4 w-4 animate-spin text-brand" />}
        </div>
    );
}
