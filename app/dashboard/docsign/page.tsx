"use client";

import React, { useState, useEffect, useRef } from "react";
import {
    Upload,
    FileText,
    Clock,
    Trash2,
    Download,
    Check,
    PenLine,
    Loader2,
    Search,
    RotateCcw,
    Share2,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import dynamic from "next/dynamic";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useInfiniteScroll } from "@/app/lib/useInfiniteScroll";
import { Button, Card, Chip, PageHead } from "@/components/dashboard/ui";

const PdfEditor = dynamic(() => import("@/components/docsign/PdfEditor"), {
    ssr: false,
    loading: () => (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/10 backdrop-blur-sm">
            <div className="flex flex-col items-center rounded-2xl border border-line bg-white px-10 py-8">
                <Loader2 className="mb-3 h-6 w-6 animate-spin text-brand" />
                <p className="text-sm font-medium text-ink-2">Opening the editor…</p>
            </div>
        </div>
    )
});

const PdfPreview = dynamic(() => import("@/components/docsign/PdfPreview"), { ssr: false });

interface Document {
    id: string;
    name: string;
    status: 'pending' | 'signed';
    created_at: string;
    signed_at: string | null;
    signed_path?: string | null;
    metadata?: {
        fields?: any[];
        html_content?: string;
    };
}

function dayLabel(value?: string | null) {
    if (!value) return "";
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const day = new Date(d);
    day.setHours(0, 0, 0, 0);
    const diff = Math.round((today.getTime() - day.getTime()) / 86400000);
    if (diff === 0) return "Today";
    if (diff === 1) return "Yesterday";
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/** "today", "yesterday" or "10 Dec", for use mid-sentence. */
function relDay(value?: string | null) {
    const label = dayLabel(value);
    return label === "Today" || label === "Yesterday" ? label.toLowerCase() : label;
}

function filledCount(doc?: Document | null) {
    return (doc?.metadata?.fields ?? []).filter((f: any) => f && String(f.value ?? "").trim()).length;
}

function StatTile({ icon: Icon, tone, value, label }: { icon: React.ComponentType<{ className?: string }>; tone: string; value: number; label: string }) {
    return (
        <Card className="flex items-center gap-3.5 px-5 py-[18px]">
            <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]", tone)}>
                <Icon className="h-[18px] w-[18px]" />
            </span>
            <div>
                <div className="text-2xl font-medium leading-7 tracking-[-0.02em] text-ink">{value}</div>
                <div className="text-sm leading-5 text-ink-3">{label}</div>
            </div>
        </Card>
    );
}

export default function DocSignPage() {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [total, setTotal] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [isUploading, setIsUploading] = useState(false);
    const [isSharingDocId, setIsSharingDocId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedId, setSelectedId] = useState<string | null>(null);
    // The preview's page, kept per document so switching documents starts at page 1.
    const [pageInfo, setPageInfo] = useState<{ id: string | null; page: number; count: number | null }>({ id: null, page: 1, count: null });
    const previewRef = useRef<HTMLDivElement>(null);

    // Standard PDF Editing
    const [editingDocId, setEditingDocId] = useState<string | null>(null);
    const [editingDocUrl, setEditingDocUrl] = useState<string | null>(null);
    const [editingFields, setEditingFields] = useState<any[]>([]);

    const [isDeletingDocument, setIsDeletingDocument] = useState(false);
    const [isClearingHistory, setIsClearingHistory] = useState(false);
    const [confirmModal, setConfirmModal] = useState<{ title: string; description: string; confirmLabel?: string; onConfirm: () => void } | null>(null);

    const fetchDocuments = async (page = 1, reset = false) => {
        if (reset || page === 1) setIsLoading(true);
        else setIsLoadingMore(true);

        try {
            const res = await api.get('/documents', {
                params: {
                    page,
                    per_page: 12,
                },
            });

            const data: Document[] = res.data?.data || [];
            const meta = res.data?.meta;

            setDocuments(prev => (page === 1 ? data : [...prev, ...data]));
            setHasMore(!!meta?.has_more);
            setCurrentPage(meta?.current_page || page);
            if (typeof meta?.total === "number") setTotal(meta.total);
        } catch (error) {
            console.error("Failed to fetch documents");
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    };

    useEffect(() => {
        fetchDocuments(1, true);
    }, []);

    const { sentinelRef } = useInfiniteScroll({
        hasMore,
        isLoading: isLoading || isLoadingMore,
        onLoadMore: () => {
            if (!hasMore) return;
            fetchDocuments(currentPage + 1, false);
        },
    });

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        if (file.type !== "application/pdf") {
            toast.error("Please upload a PDF file.");
            return;
        }

        setIsUploading(true);
        const formData = new FormData();
        formData.append("document", file);

        try {
            const res = await api.post('/documents/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const doc = res.data?.document ?? res.data;
            if (doc && typeof doc === 'object') {
                setDocuments(prev => [doc, ...prev]);
                setTotal((t) => (t == null ? t : t + 1));
                if (doc.id) setSelectedId(String(doc.id));
            }
            toast.success("Document uploaded. Open it to fill and sign.");
        } catch (error) {
            toast.error("Upload failed. Please try again.");
        } finally {
            setIsUploading(false);
        }
    };

    const handleDelete = async (id: string) => {
        setConfirmModal({
            title: "Delete document",
            description: "Are you sure you want to delete this document? This can't be undone.",
            confirmLabel: "Delete document",
            onConfirm: () => doDelete(id),
        });
    };

    const doDelete = async (id: string) => {
        setConfirmModal(null);
        setIsDeletingDocument(true);
        try {
            await api.delete(`/documents/${id}`);
            setDocuments((prev) => prev.filter(d => d.id !== id));
            setTotal((t) => (t == null ? t : Math.max(0, t - 1)));
            if (selectedId === id) setSelectedId(null);
            toast.success("Document deleted.");
        } catch (error) {
            toast.error("Failed to delete document.");
        } finally {
            setIsDeletingDocument(false);
        }
    };

    const handleDownload = async (id: string, name: string, status: string) => {
        const type = status === 'signed' ? 'signed' : 'original';
        const tid = toast.loading("Preparing download...");

        try {
            const res = await api.get(`/documents/${id}/download?type=${type}`, {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `${type === 'signed' ? 'signed_' : ''}${name}`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            toast.success("Download started!", { id: tid });
        } catch (error) {
            console.error(error);
            toast.error("Download failed. Please try again.", { id: tid });
        }
    };

    const startSigning = async (doc: Document) => {
        let fresh: Document;
        try {
            const res = await api.get(`/documents/${doc.id}`);
            fresh = res.data;
            setDocuments((prev) => prev.map((d) => (d.id === fresh.id ? { ...d, ...fresh } : d)));
        } catch {
            toast.error("Could not load the latest version of this document.");
            return;
        }

        if (fresh.metadata?.html_content) {
            toast.error(
                "This document was created with a retired template format. Delete it or export the HTML elsewhere; only PDF documents are supported in DocSign now."
            );
            return;
        }

        const hasSignedCopy = !!fresh.signed_path;
        const pdfType = hasSignedCopy ? "signed" : "original";
        const url = `${process.env.NEXT_PUBLIC_API_URL}/documents/${fresh.id}/download?type=${pdfType}`;

        const rawFields = fresh.metadata?.fields || [];
        const overlayFields = hasSignedCopy
            ? rawFields.filter((f: { owner_type?: string }) => (f?.owner_type ?? "owner") !== "guest")
            : rawFields;

        setEditingDocId(fresh.id);
        setEditingDocUrl(url);
        setEditingFields(overlayFields);
    };

    const handleShareAnonymous = async (doc: Document) => {
        setIsSharingDocId(doc.id);
        const tid = toast.loading("Creating share link...");
        try {
            const res = await api.post(`/documents/${doc.id}/share-anonymous`);
            const signUrl = res.data?.sign_url;
            if (!signUrl) throw new Error("Missing sign URL");

            if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
                await navigator.share({
                    title: `Sign document: ${doc.name}`,
                    text: "Please review and sign this document.",
                    url: signUrl,
                });
                toast.success("Share opened successfully.", { id: tid });
            } else {
                await navigator.clipboard.writeText(signUrl);
                toast.success("Signing link copied to clipboard!", { id: tid });
            }
        } catch (error) {
            toast.error("Failed to create share link.", { id: tid });
        } finally {
            setIsSharingDocId(null);
        }
    };

    const handleClearHistory = async () => {
        setConfirmModal({
            title: "Clear AI history",
            description: "This clears what AI remembers from fields you've filled before. It can't be undone.",
            confirmLabel: "Clear history",
            onConfirm: doClearHistory,
        });
    };

    const doClearHistory = async () => {
        setConfirmModal(null);
        setIsClearingHistory(true);
        try {
            await api.post('/documents/clear-memory');
            toast.success("Field memory cleared successfully.");
        } catch (error) {
            toast.error("Failed to clear history.");
        } finally {
            setIsClearingHistory(false);
        }
    };

    const filteredDocs = (documents ?? []).filter(d =>
        String(d?.name ?? '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const selected = documents.find((d) => d.id === selectedId) ?? filteredDocs[0] ?? null;
    const signedCount = documents.filter(d => d.status === 'signed').length;
    const pendingCount = documents.filter(d => d.status === 'pending').length;
    const totalCount = total ?? documents.length;
    const previewUrl = selected
        ? `${process.env.NEXT_PUBLIC_API_URL}/documents/${selected.id}/download?type=${selected.signed_path || selected.status === 'signed' ? 'signed' : 'original'}`
        : null;
    const filled = filledCount(selected);

    const samePage = pageInfo.id === (selected?.id ?? null);
    const previewPage = samePage ? pageInfo.page : 1;
    const pageCount = samePage ? pageInfo.count : null;
    const setPreviewPage = (fn: (p: number) => number) =>
        setPageInfo({ id: selected?.id ?? null, page: fn(previewPage), count: pageCount });
    const setPageCount = (count: number) => setPageInfo((prev) => ({ id: selected?.id ?? null, page: prev.id === (selected?.id ?? null) ? prev.page : 1, count }));

    const uploadInput = <input type="file" className="sr-only" accept=".pdf,application/pdf" onChange={handleFileUpload} disabled={isUploading} />;

    return (
        <div className="w-full space-y-6 pb-12">
            <PageHead
                eyebrow={<Chip tone="green" icon={PenLine}>DocSign Pro</Chip>}
                title="Document signing"
                subtitle="Upload contracts, offer letters or NDAs. Fill them in seconds with AI and add your signature."
                actions={
                    <>
                        <Button icon={RotateCcw} onClick={handleClearHistory} loading={isClearingHistory}>
                            Clear AI history
                        </Button>
                        <label
                            className={cn(
                                "inline-flex h-[42px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-brand px-4 text-sm font-medium text-white transition-colors focus-within:ring-4 focus-within:ring-brand/20 hover:bg-brand-deep",
                                isUploading && "pointer-events-none opacity-60"
                            )}
                        >
                            {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                            {isUploading ? "Uploading..." : "Upload PDF"}
                            {uploadInput}
                        </label>
                    </>
                }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatTile icon={FileText} tone="bg-brand-50 text-brand" value={totalCount} label="Total documents" />
                <StatTile icon={Check} tone="bg-ok-bg text-ok" value={signedCount} label="Signed" />
                <StatTile icon={Clock} tone="bg-warn-bg text-warn" value={pendingCount} label="Waiting on you" />
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
                {/* Document list */}
                <Card className="overflow-hidden">
                    <div className="flex flex-col gap-3 px-5 py-[18px] sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="text-base font-semibold leading-[22px] tracking-[-0.01em] text-ink">Your documents</h3>
                            <p className="mt-0.5 text-[13px] leading-[18px] text-ink-3">
                                {totalCount} {totalCount === 1 ? "file" : "files"}
                                {pendingCount > 0 && ` · ${pendingCount} need${pendingCount === 1 ? "s" : ""} your signature`}
                            </p>
                        </div>
                        <div className="relative w-full sm:w-[220px]">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-4" />
                            <input
                                type="text"
                                placeholder="Search documents"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="h-9 w-full rounded-[10px] border border-line bg-white pl-[33px] pr-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-4 focus:border-brand focus:ring-4 focus:ring-brand/10"
                            />
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="divide-y divide-line border-t border-line">
                            {[0, 1, 2].map((i) => (
                                <div key={i} className="flex items-center gap-3 px-5 py-4">
                                    <div className="h-9 w-9 animate-pulse rounded-lg bg-soft" />
                                    <div className="flex-1 space-y-2">
                                        <div className="h-3.5 w-1/2 animate-pulse rounded bg-soft" />
                                        <div className="h-3 w-1/4 animate-pulse rounded bg-soft" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : filteredDocs.length > 0 ? (
                        <div className="divide-y divide-line border-t border-line">
                            {filteredDocs.map((doc) => {
                                const active = selected?.id === doc.id;
                                const signed = doc.status === "signed";
                                return (
                                    <button
                                        key={doc.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedId(doc.id);
                                            if (window.innerWidth < 1024) {
                                                requestAnimationFrame(() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
                                            }
                                        }}
                                        aria-pressed={active}
                                        className={cn(
                                            "flex w-full items-center gap-3 px-5 py-4 text-left transition-colors",
                                            active ? "bg-brand-50" : "hover:bg-soft/60"
                                        )}
                                    >
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-danger">
                                            <FileText className="h-4 w-4" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-[15px] font-medium leading-5 text-ink">{doc.name}</span>
                                            <span className="mt-px block truncate text-[13px] leading-[18px] text-ink-3">
                                                {signed && doc.signed_at ? `Signed ${relDay(doc.signed_at)}` : "PDF"}
                                                {filledCount(doc) > 0 && ` · ${filledCount(doc)} ${filledCount(doc) === 1 ? "field" : "fields"} filled`}
                                            </span>
                                        </span>
                                        <Chip tone={signed ? "green" : "amber"} dot className="hidden sm:inline-flex">
                                            {signed ? "Signed" : "Waiting on you"}
                                        </Chip>
                                        <span className="w-[68px] shrink-0 text-right text-[13px] text-ink-4">{dayLabel(doc.created_at)}</span>
                                    </button>
                                );
                            })}
                            {hasMore && (
                                <div ref={sentinelRef} className="flex items-center justify-center py-5">
                                    {isLoadingMore && <Loader2 className="h-4 w-4 animate-spin text-brand" />}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center border-t border-line px-6 py-14 text-center">
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-soft text-ink-3">
                                <FileText className="h-5 w-5" />
                            </span>
                            <div className="mt-3.5 text-[15px] font-semibold text-ink">
                                {searchQuery ? "No documents match that search" : "No documents yet"}
                            </div>
                            <p className="mt-1.5 max-w-xs text-[13px] leading-5 text-ink-3">
                                {searchQuery ? "Try another name." : "Upload an offer letter, NDA or contract as a PDF to fill and sign it."}
                            </p>
                            {!searchQuery && (
                                <label className="mt-4 inline-flex h-[42px] cursor-pointer items-center gap-2 rounded-[10px] bg-night px-4 text-sm font-medium text-white transition-colors hover:bg-black">
                                    <Upload className="h-4 w-4" />
                                    Upload your first PDF
                                    {uploadInput}
                                </label>
                            )}
                        </div>
                    )}
                </Card>

                {/* Preview */}
                <div ref={previewRef} className="scroll-mt-6 lg:sticky lg:top-6">
                    <Card className="space-y-4 p-5">
                        {selected && previewUrl ? (
                            <>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h3 className="truncate text-base font-semibold leading-[22px] tracking-[-0.01em] text-ink">{selected.name}</h3>
                                        <p className="mt-0.5 text-[13px] leading-[18px] text-ink-3">
                                            {pageCount ? `Page ${previewPage} of ${pageCount}` : "Loading pages…"}
                                        </p>
                                    </div>
                                    {filled > 0 && (
                                        <Chip tone="blue" icon={Check}>
                                            {filled} {filled === 1 ? "field" : "fields"} filled
                                        </Chip>
                                    )}
                                </div>

                                <div className="relative rounded-xl bg-soft p-4 pb-16">
                                    <div className="mx-auto max-w-[330px]">
                                        <PdfPreview url={previewUrl} page={previewPage} onPages={setPageCount} />
                                    </div>
                                    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-xl bg-night p-1.5 shadow-[0_8px_24px_-8px_rgba(11,11,13,0.5)]">
                                        <button
                                            onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                                            disabled={previewPage <= 1}
                                            aria-label="Previous page"
                                            title="Previous page"
                                            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30"
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={() => setPreviewPage((p) => Math.min(pageCount ?? p, p + 1))}
                                            disabled={!pageCount || previewPage >= pageCount}
                                            aria-label="Next page"
                                            title="Next page"
                                            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30"
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </button>
                                        <span className="mx-0.5 h-5 w-px bg-white/15" />
                                        <button
                                            onClick={() => handleShareAnonymous(selected)}
                                            disabled={isSharingDocId === selected.id}
                                            aria-label="Share a signing link"
                                            title="Share a signing link"
                                            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
                                        >
                                            {isSharingDocId === selected.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
                                        </button>
                                        <button
                                            onClick={() => handleDownload(selected.id, selected.name, selected.status)}
                                            aria-label="Download"
                                            title="Download"
                                            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                                        >
                                            <Download className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(selected.id)}
                                            aria-label="Delete"
                                            title="Delete"
                                            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-danger hover:text-white"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>

                                <Button variant="primary" icon={PenLine} onClick={() => startSigning(selected)} className="w-full">
                                    {selected.status === "signed" ? "Edit or sign again" : "Fill & sign document"}
                                </Button>
                            </>
                        ) : (
                            <div className="flex min-h-[360px] flex-col items-center justify-center px-6 text-center">
                                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand">
                                    <PenLine className="h-5 w-5" />
                                </span>
                                <div className="mt-3.5 text-[15px] font-semibold text-ink">Pick a document</div>
                                <p className="mt-1.5 max-w-xs text-[13px] leading-5 text-ink-3">
                                    Its first page shows here. Open it to let AI fill the fields, then add your signature.
                                </p>
                            </div>
                        )}
                    </Card>
                </div>
            </div>

            {/* PDF Editor Overlay */}
            {editingDocId && editingDocUrl && (
                <div className="fixed inset-0 z-[60] bg-white flex flex-col">
                    <PdfEditor
                        documentId={editingDocId}
                        pdfUrl={editingDocUrl}
                        initialFields={editingFields}
                        onSaved={() => {
                            fetchDocuments(1, true);
                        }}
                        onClose={() => {
                            setEditingDocId(null);
                            setEditingDocUrl(null);
                        }}
                        title={documents.find((d) => String(d.id) === String(editingDocId))?.name}
                    />
                </div>
            )}

            <ConfirmModal
                isOpen={!!confirmModal}
                onClose={() => setConfirmModal(null)}
                onConfirm={() => confirmModal?.onConfirm()}
                title={confirmModal?.title ?? ""}
                description={confirmModal?.description ?? ""}
                confirmLabel={confirmModal?.confirmLabel}
                isLoading={isDeletingDocument || isClearingHistory}
            />
        </div>
    );
}
