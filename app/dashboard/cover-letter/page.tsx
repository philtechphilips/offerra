"use client";

import React, { useState } from "react";
import { FileText, Sparkles, Copy, Check, Download, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import CVPreviewModal from "@/components/ui/CVPreviewModal";
import { Button, Card, Chip, PageHead, Segmented, StepCard } from "@/components/dashboard/ui";
import {
    HistoryMenu,
    JobDescriptionBox,
    OutputPlaceholder,
    PaperText,
    ResumeStep,
    labelFor,
    printText,
    useJobFromQuery,
    useLocalHistory,
    useResumes,
} from "@/components/dashboard/writer";

interface CoverLetterResult {
    cover_letter: string;
    strategic_approach: string;
}

type Tone = "professional" | "conversational" | "executive";

const TONE_LABEL: Record<Tone, string> = {
    professional: "Professional",
    conversational: "Conversational",
    executive: "Executive",
};

type SavedLetter = {
    id: string;
    createdAt: string;
    label: string;
    letter: string;
    jobDescription: string;
    strategy: string;
    tone: Tone;
};

export default function CoverLetterWriterPage() {
    const [jobDescription, setJobDescription] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [tone, setTone] = useState<Tone>("professional");
    const [result, setResult] = useState<CoverLetterResult | null>(null);
    const [seconds, setSeconds] = useState<number | null>(null);
    const [editedLetter, setEditedLetter] = useState("");
    const [hasCopied, setHasCopied] = useState(false);
    const [previewCv, setPreviewCv] = useState<any | null>(null);

    const { cvs, loading: cvsLoading, selectedId: selectedCvId, setSelectedId: setSelectedCvId } = useResumes();
    const jobLabel = useJobFromQuery(setJobDescription);
    const history = useLocalHistory<SavedLetter>("offerra-cover-letters-v1");

    const handleGenerate = async () => {
        if (!jobDescription.trim()) {
            toast.error("Please paste the job description first.");
            return;
        }
        setIsGenerating(true);
        const startedAt = Date.now();
        const loadingId = toast.loading("Writing your cover letter...");
        try {
            const res = await api.post('/cv/cover-letter', {
                job_description: jobDescription,
                cv_id: selectedCvId,
                tone,
            });
            const letter = res.data?.cover_letter ?? "";
            setResult(res.data);
            setEditedLetter(letter);
            setSeconds(Math.max(1, Math.round((Date.now() - startedAt) / 1000)));
            if (letter) {
                history.add({
                    id: String(Date.now()),
                    createdAt: new Date().toISOString(),
                    label: labelFor(jobLabel, jobDescription, "Cover letter"),
                    letter,
                    jobDescription,
                    strategy: res.data?.strategic_approach ?? "",
                    tone,
                });
            }
            toast.success("Your cover letter is ready.", { id: loadingId });
        } catch (err: any) {
            toast.error(err.response?.data?.error || "Failed to generate cover letter.", { id: loadingId });
        } finally {
            setIsGenerating(false);
        }
    };

    const openSaved = (id: string) => {
        const item = history.items.find((h) => h.id === id);
        if (!item) return;
        setResult({ cover_letter: item.letter, strategic_approach: item.strategy });
        setEditedLetter(item.letter);
        setJobDescription(item.jobDescription);
        setTone(item.tone ?? "professional");
        setSeconds(null);
    };

    const copyToClipboard = () => {
        if (!result) return;
        navigator.clipboard.writeText(editedLetter ?? '');
        setHasCopied(true);
        toast.success("Copied to clipboard!");
        setTimeout(() => setHasCopied(false), 2000);
    };

    return (
        <div className="w-full space-y-6 pb-12">
            <PageHead
                eyebrow={<Chip tone="blue" icon={Sparkles}>AI-powered</Chip>}
                title="Cover letter writer"
                subtitle="Paste a job description and AI drafts a letter that fits your CV and the role."
                actions={
                    <HistoryMenu
                        title="Recent letters"
                        note="Saved in this browser only."
                        empty="Letters you write show up here."
                        items={history.items.map((h) => ({
                            id: h.id,
                            title: h.label,
                            meta: `${new Date(h.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })} · ${TONE_LABEL[h.tone] ?? "Professional"}`,
                        }))}
                        onOpen={openSaved}
                        onRemove={history.remove}
                    />
                }
            />

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,0.63fr)_minmax(0,1fr)]">
                <div className="space-y-4 lg:sticky lg:top-6">
                    <ResumeStep
                        cvs={cvs}
                        loading={cvsLoading}
                        selectedId={selectedCvId}
                        onSelect={setSelectedCvId}
                        onPreview={setPreviewCv}
                    />

                    <StepCard n={2} title="Job description" subtitle={jobLabel ?? "The more detail, the better the letter"}>
                        <JobDescriptionBox
                            value={jobDescription}
                            onChange={setJobDescription}
                            placeholder="Paste the job description here: the role, what they need and what the company does."
                        />
                    </StepCard>

                    <StepCard n={3} title="Tone">
                        <Segmented
                            full
                            value={tone}
                            onChange={setTone}
                            options={(Object.keys(TONE_LABEL) as Tone[]).map((t) => ({ value: t, label: TONE_LABEL[t] }))}
                        />
                    </StepCard>

                    <Button
                        variant="primary"
                        size="lg"
                        icon={result ? RefreshCw : Sparkles}
                        loading={isGenerating}
                        onClick={handleGenerate}
                        disabled={!jobDescription.trim() || !selectedCvId}
                        className="w-full"
                    >
                        {isGenerating ? "Writing your letter..." : result ? "Regenerate letter" : "Write my letter"}
                    </Button>
                </div>

                <Card className="overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                        <div className="flex items-center gap-3">
                            <h3 className="text-[15px] font-semibold leading-5 text-ink">Cover letter</h3>
                            {result && seconds != null && (
                                <Chip tone="green" dot>
                                    Ready in {seconds} {seconds === 1 ? "second" : "seconds"}
                                </Chip>
                            )}
                            {result && seconds == null && <Chip tone="gray">From history</Chip>}
                        </div>
                        {result && (
                            <div className="flex items-center gap-2.5">
                                <Button size="sm" icon={hasCopied ? Check : Copy} onClick={copyToClipboard} className="h-[34px] rounded-[10px]">
                                    {hasCopied ? "Copied" : "Copy"}
                                </Button>
                                <Button size="sm" variant="dark" icon={Download} onClick={() => printText("Cover Letter", editedLetter)} className="rounded-[10px]">
                                    Export PDF
                                </Button>
                            </div>
                        )}
                    </div>

                    {result ? (
                        <>
                            <div className="px-6 pb-7 pt-8 sm:px-10">
                                <PaperText value={editedLetter} onChange={setEditedLetter} label="Cover letter text" />
                            </div>
                            {result.strategic_approach && (
                                <div className="px-6 pb-6">
                                    <div className="flex gap-3 rounded-xl bg-brand-50 p-4">
                                        <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg bg-white text-brand">
                                            <Sparkles className="h-[15px] w-[15px]" />
                                        </span>
                                        <div className="space-y-0.5">
                                            <div className="text-[13px] font-semibold leading-[18px] text-brand-deep">How this letter is positioned</div>
                                            <p className="text-[13px] leading-[19px] text-ink-2">{result.strategic_approach}</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <OutputPlaceholder
                            icon={FileText}
                            busy={isGenerating}
                            title="Your letter shows up here"
                            busyTitle="Writing your letter…"
                            body="Pick a resume, paste the job description and choose a tone. You can edit every word before you send it."
                            busyBody="Matching your strongest experience to what this role asks for. This usually takes 10 to 30 seconds."
                        />
                    )}
                </Card>
            </div>

            <CVPreviewModal cv={previewCv} onClose={() => setPreviewCv(null)} />
        </div>
    );
}
