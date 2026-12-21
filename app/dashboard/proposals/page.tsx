"use client";

import React, { useState } from "react";
import { MessageSquareText, Sparkles, Copy, Check, Download, RefreshCw } from "lucide-react";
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

interface ProposalResult {
    proposal: string;
    strategy_used: string;
}

type Channel = "upwork" | "referral" | "outreach";

const CHANNEL_LABEL: Record<Channel, string> = {
    upwork: "Upwork",
    referral: "Referral",
    outreach: "Direct outreach",
};

type SavedProposal = {
    id: string;
    createdAt: string;
    label: string;
    proposal: string;
    strategy: string;
    jobDescription: string;
    channel: Channel;
};

export default function ProposalWriterPage() {
    const [jobDescription, setJobDescription] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [channel, setChannel] = useState<Channel>("upwork");
    const [result, setResult] = useState<ProposalResult | null>(null);
    const [seconds, setSeconds] = useState<number | null>(null);
    const [editedProposal, setEditedProposal] = useState("");
    const [hasCopied, setHasCopied] = useState(false);
    const [previewCv, setPreviewCv] = useState<any | null>(null);

    const { cvs, loading: cvsLoading, selectedId: selectedCvId, setSelectedId: setSelectedCvId } = useResumes();
    const jobLabel = useJobFromQuery(setJobDescription);
    const history = useLocalHistory<SavedProposal>("offerra-proposals-v1");

    const handleGenerate = async () => {
        if (!jobDescription.trim()) {
            toast.error("Please paste the job description first.");
            return;
        }
        setIsGenerating(true);
        const startedAt = Date.now();
        const loadingId = toast.loading("Writing your proposal...");
        try {
            const res = await api.post('/cv/proposal', {
                job_description: jobDescription,
                cv_id: selectedCvId,
                channel,
            });
            const text = res.data?.proposal ?? "";
            setResult(res.data);
            setEditedProposal(text);
            setSeconds(Math.max(1, Math.round((Date.now() - startedAt) / 1000)));
            if (text) {
                history.add({
                    id: String(Date.now()),
                    createdAt: new Date().toISOString(),
                    label: labelFor(jobLabel, jobDescription, "Proposal"),
                    proposal: text,
                    strategy: res.data?.strategy_used ?? "",
                    jobDescription,
                    channel,
                });
            }
            toast.success("Your proposal is ready.", { id: loadingId });
        } catch (err: any) {
            toast.error(err.response?.data?.error || "Failed to generate proposal.", { id: loadingId });
        } finally {
            setIsGenerating(false);
        }
    };

    const openSaved = (id: string) => {
        const item = history.items.find((h) => h.id === id);
        if (!item) return;
        setResult({ proposal: item.proposal, strategy_used: item.strategy });
        setEditedProposal(item.proposal);
        setJobDescription(item.jobDescription);
        setChannel(item.channel ?? "upwork");
        setSeconds(null);
    };

    const copyToClipboard = () => {
        if (!result) return;
        navigator.clipboard.writeText(editedProposal ?? '');
        setHasCopied(true);
        toast.success("Copied to clipboard!");
        setTimeout(() => setHasCopied(false), 2000);
    };

    return (
        <div className="w-full space-y-6 pb-12">
            <PageHead
                eyebrow={<Chip tone="blue" icon={Sparkles}>AI-powered</Chip>}
                title="Proposal writer"
                subtitle="Generate proposals for Upwork, referrals or direct outreach — tailored to the post and your background."
                actions={
                    <HistoryMenu
                        title="Recent proposals"
                        note="Saved in this browser only."
                        empty="Proposals you write show up here."
                        icon={MessageSquareText}
                        items={history.items.map((h) => ({
                            id: h.id,
                            title: h.label,
                            meta: `${new Date(h.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })} · ${CHANNEL_LABEL[h.channel] ?? "Upwork"}`,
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

                    <StepCard n={2} title="Job or gig post" subtitle={jobLabel ?? "Paste the post, the role or what the client needs"}>
                        <JobDescriptionBox
                            value={jobDescription}
                            onChange={setJobDescription}
                            placeholder="Paste the job post: what they're building, the skills they want and any must-haves."
                        />
                    </StepCard>

                    <StepCard n={3} title="Channel">
                        <Segmented
                            full
                            value={channel}
                            onChange={setChannel}
                            options={(Object.keys(CHANNEL_LABEL) as Channel[]).map((c) => ({ value: c, label: CHANNEL_LABEL[c] }))}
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
                        {isGenerating ? "Writing your proposal..." : result ? "Regenerate proposal" : "Write my proposal"}
                    </Button>
                </div>

                <Card className="overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                        <div className="flex items-center gap-3">
                            <h3 className="text-[15px] font-semibold leading-5 text-ink">Proposal</h3>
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
                                <Button size="sm" variant="dark" icon={Download} onClick={() => printText("Proposal", editedProposal)} className="rounded-[10px]">
                                    Export PDF
                                </Button>
                            </div>
                        )}
                    </div>

                    {result ? (
                        <>
                            <div className="px-6 pb-7 pt-8 sm:px-8">
                                <PaperText value={editedProposal} onChange={setEditedProposal} label="Proposal text" />
                            </div>
                            {result.strategy_used && (
                                <div className="px-6 pb-6">
                                    <div className="flex gap-3 rounded-xl bg-brand-50 p-4">
                                        <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg bg-white text-brand">
                                            <Sparkles className="h-[15px] w-[15px]" />
                                        </span>
                                        <div className="space-y-0.5">
                                            <div className="text-[13px] font-semibold leading-[18px] text-brand-deep">Why this approach</div>
                                            <p className="text-[13px] leading-[19px] text-ink-2">{result.strategy_used}</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <OutputPlaceholder
                            icon={MessageSquareText}
                            busy={isGenerating}
                            title="Your proposal shows up here"
                            busyTitle="Writing your proposal…"
                            body="Pick a resume, paste the post and choose where you're sending it. You can edit every word before you send."
                            busyBody="Opening with the client's problem and backing it with your best matching work. This usually takes 10 to 30 seconds."
                        />
                    )}
                </Card>
            </div>

            <CVPreviewModal cv={previewCv} onClose={() => setPreviewCv(null)} />
        </div>
    );
}
