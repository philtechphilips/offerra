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
import { Button, Chip, PageHead, inputClass } from "@/components/dashboard/ui";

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
                toast.success("Link ready.", { id: tid });
            } else {
                await navigator.clipboard.writeText(signUrl);
                toast.success("Signing link copied. Paste it to whoever needs to sign.", { id: tid });
            }
        } catch (error) {
            toast.error("Failed to create share link.", { id: tid });
        } finally {
            setIsSharingDocId(null);
        }
    };

    const handleClearHistory = async () => {
        setConfirmModal({
            title: "Forget past answers?",
            description: "Offerra remembers what you’ve typed into documents before, so it can fill the next one. This wipes that for good.",
            confirmLabel: "Forget them",
            onConfirm: doClearHistory,
        });
    };

    const doClearHistory = async () => {
        setConfirmModal(null);
        setIsClearingHistory(true);
        try {
            await api.post('/documents/clear-memory');
            toast.success("Done. It starts fresh from here.");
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
        <div className="space-y-10">
            <PageHead
                title="Documents"
                subtitle="Offer letters, contracts and NDAs. Upload the PDF, let Offerra fill in what it knows, then sign."
                actions={
                    <label
                        className={cn(
                            "inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[11px] bg-brand px-[18px] font-display text-[15px] font-medium text-white transition-colors focus-within:ring-4 focus-within:ring-brand/20 hover:bg-brand-deep",
                            isUploading && "pointer-events-none opacity-60"
                        )}
                    >
                        {isUploading ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <Upload className="h-[18px] w-[18px]" />}
                        {isUploading ? "Uploading" : "Upload a PDF"}
                        {uploadInput}
                    </label>
                }
            />

            {isLoading ? (
                <div className="grid animate-pulse gap-12 lg:grid-cols-[minmax(0,1fr)_400px]">
                    <div className="h-[420px] rounded-[22px] bg-soft" />
                    <div className="h-[420px] rounded-[22px] bg-soft" />
                </div>
            ) : documents.length === 0 ? (
                <label className="flex cursor-pointer flex-col items-center rounded-[26px] border-2 border-dashed border-line-strong px-6 py-20 text-center transition-colors focus-within:border-brand hover:border-brand-300 hover:bg-soft">
                    <span aria-hidden className="font-signature text-[72px] leading-[70px] text-brand">Your name</span>
                    <span className="mt-5 font-display text-[24px] font-medium leading-[30px] tracking-[-0.025em] text-ink">Got something to sign?</span>
                    <span className="mt-2 max-w-[420px] text-base leading-[25px] text-ink-3">Upload the PDF. No printing, no scanning, and the other side can sign from a link.</span>
                    <span className="mt-6 inline-flex h-11 items-center gap-2 rounded-[11px] bg-brand px-[18px] font-display text-[15px] font-medium text-white">
                        <Upload className="h-[18px] w-[18px]" />
                        Upload your first PDF
                    </span>
                    {uploadInput}
                </label>
            ) : (
                <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
                    <section className="min-w-0">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-base text-ink-3">
                                {totalCount} {totalCount === 1 ? "document" : "documents"}, {signedCount} signed{pendingCount > 0 && <span className="font-medium text-warn">, {pendingCount} waiting on you</span>}
                            </p>
                            {documents.length > 5 && (
                                <div className="relative sm:w-[240px]">
                                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-4" />
                                    <input aria-label="Search documents" placeholder="Search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className={cn(inputClass, "pl-11")} />
                                </div>
                            )}
                        </div>
                        <ul className="mt-4 divide-y divide-line border-y border-line">
                            {filteredDocs.map((doc) => {
                                const active = selected?.id === doc.id;
                                const signed = doc.status === "signed";
                                return (
                                    <li key={doc.id}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedId(doc.id);
                                                if (window.innerWidth < 1024) {
                                                    requestAnimationFrame(() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
                                                }
                                            }}
                                            aria-pressed={active}
                                            className="group flex w-full items-center gap-4 rounded-xl py-4 text-left outline-none focus-visible:ring-4 focus-visible:ring-brand/15"
                                        >
                                            <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors", active ? "bg-brand text-white" : "bg-soft text-ink-3 group-hover:bg-brand-50 group-hover:text-brand")}>
                                                <FileText className="h-5 w-5" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className={cn("block truncate text-base font-medium leading-6", active ? "text-brand" : "text-ink group-hover:text-brand")}>{doc.name}</span>
                                                <span className="block truncate text-[15px] text-ink-3">{signed && doc.signed_at ? `Signed ${relDay(doc.signed_at)}` : `Added ${relDay(doc.created_at)}`}</span>
                                            </span>
                                            <Chip tone={signed ? "green" : "amber"} dot>
                                                {signed ? "Signed" : "To sign"}
                                            </Chip>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                        {filteredDocs.length === 0 && <p className="py-10 text-center text-base text-ink-3">No document has that name.</p>}
                        {hasMore && (
                            <div ref={sentinelRef} className="flex items-center justify-center py-5">
                                {isLoadingMore && <Loader2 className="h-5 w-5 animate-spin text-brand" />}
                            </div>
                        )}
                        <button onClick={handleClearHistory} disabled={isClearingHistory} className="mt-6 text-[15px] font-medium text-ink-3 hover:text-ink disabled:opacity-60">
                            Forget the answers I’ve filled in before
                        </button>
                    </section>

                    {selected && previewUrl && (
                        <section ref={previewRef} className="scroll-mt-6 lg:sticky lg:top-8">
                            <div className="rounded-[22px] bg-soft p-6">
                                <div className="mx-auto max-w-[340px]">
                                    <PdfPreview url={previewUrl} page={previewPage} onPages={setPageCount} />
                                </div>
                                {(pageCount ?? 0) > 1 && (
                                    <div className="mt-4 flex items-center justify-center gap-3 text-[15px] text-ink-2">
                                        <button onClick={() => setPreviewPage((p) => Math.max(1, p - 1))} disabled={previewPage <= 1} aria-label="Previous page" className="flex h-9 w-9 items-center justify-center rounded-[10px] hover:bg-white disabled:opacity-30">
                                            <ChevronLeft className="h-5 w-5" />
                                        </button>
                                        Page {previewPage} of {pageCount}
                                        <button onClick={() => setPreviewPage((p) => Math.min(pageCount ?? p, p + 1))} disabled={!pageCount || previewPage >= pageCount} aria-label="Next page" className="flex h-9 w-9 items-center justify-center rounded-[10px] hover:bg-white disabled:opacity-30">
                                            <ChevronRight className="h-5 w-5" />
                                        </button>
                                    </div>
                                )}
                            </div>
                            <Button variant="primary" size="lg" icon={PenLine} onClick={() => startSigning(selected)} className="mt-4 w-full">
                                {selected.status === "signed" ? "Open it again" : "Fill in and sign"}
                            </Button>
                            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                                <Button icon={Share2} loading={isSharingDocId === selected.id} onClick={() => handleShareAnonymous(selected)}>
                                    Send to sign
                                </Button>
                                <Button icon={Download} onClick={() => handleDownload(selected.id, selected.name, selected.status)}>
                                    Download
                                </Button>
                            </div>
                            <button onClick={() => handleDelete(selected.id)} className="mt-4 block w-full text-center text-[15px] font-medium text-ink-3 hover:text-danger">
                                Delete this document
                            </button>
                        </section>
                    )}
                </div>
            )}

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
