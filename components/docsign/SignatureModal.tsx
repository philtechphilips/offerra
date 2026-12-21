"use client";

import React, { useRef, useEffect, useState } from "react";
import SignaturePad from "signature_pad";
import { X, RotateCcw, Check, PenTool, Upload, Image as ImageIcon, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import api from "@/app/lib/api";
import { toast } from "sonner";
import { cn } from "@/app/lib/utils";
import { Button, EmptyState, Segmented } from "@/components/dashboard/ui";

interface SignatureModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (signatureDataUrl: string) => void;
    title?: string;
    /** Label for the confirm button, e.g. "Use initials". */
    confirmLabel?: string;
    /**
     * Signing through a share link without an account. Saved signatures need a login (a 401 would send the
     * guest to /login), so the gallery is hidden and nothing is saved for reuse.
     */
    guest?: boolean;
}

interface SavedSignature {
    id: string;
    signature_data: string;
    type: string;
}

type SignatureTab = 'draw' | 'upload' | 'gallery';

const tabFade = {
    initial: { opacity: 0, y: 4 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.15 },
};

export default function SignatureModal({ isOpen, onClose, onSave, title = "Add your signature", confirmLabel = "Use signature", guest = false }: SignatureModalProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const signaturePadRef = useRef<SignaturePad | null>(null);

    const [activeTab, setActiveTab] = useState<SignatureTab>('draw');
    const [isEmpty, setIsEmpty] = useState(true);
    const [savedSignatures, setSavedSignatures] = useState<SavedSignature[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [previewImage, setPreviewImage] = useState<string | null>(null);

    // Fetch saved signatures
    useEffect(() => {
        if (isOpen && !guest) {
            fetchSignatures();
        }
    }, [isOpen, guest]);

    // Escape closes the dialog
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOpen, onClose]);

    const fetchSignatures = async () => {
        try {
            const res = await api.get('/signatures');
            setSavedSignatures(res.data);
            if (res.data.length > 0 && activeTab === 'draw') {
                // Keep it on draw, but could switch to gallery
            }
        } catch (error) {
            console.error(error);
        }
    };

    // Initialize Signature Pad
    useEffect(() => {
        if (isOpen && activeTab === 'draw' && canvasRef.current) {
            const canvas = canvasRef.current;
            const setupCanvas = () => {
                const ratio = Math.max(window.devicePixelRatio || 1, 1);
                canvas.width = canvas.offsetWidth * ratio;
                canvas.height = canvas.offsetHeight * ratio;
                canvas.getContext("2d")?.scale(ratio, ratio);

                const pad = new SignaturePad(canvas, {
                    backgroundColor: 'rgba(255, 255, 255, 0)',
                    penColor: 'rgb(0, 0, 0)'
                });

                pad.addEventListener("endStroke", () => setIsEmpty(pad.isEmpty()));
                signaturePadRef.current = pad;
            };

            const timer = setTimeout(setupCanvas, 100);
            return () => {
                clearTimeout(timer);
                if (signaturePadRef.current) {
                    signaturePadRef.current.off();
                    signaturePadRef.current = null;
                }
            };
        }
    }, [isOpen, activeTab]);

    const handleClear = () => {
        if (signaturePadRef.current) {
            signaturePadRef.current.clear();
            setIsEmpty(true);
        }
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreviewImage(reader.result as string);
                setIsEmpty(false);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleFinalSave = async () => {
        let finalDataUrl = "";
        let type = activeTab;

        if (activeTab === 'draw' && signaturePadRef.current) {
            finalDataUrl = signaturePadRef.current.toDataURL("image/png");
        } else if (activeTab === 'upload' && previewImage) {
            finalDataUrl = previewImage;
        } else if (activeTab === 'gallery' && previewImage) {
            finalDataUrl = previewImage;
        }

        if (!finalDataUrl) return;

        setIsLoading(true);
        try {
            // Save to backend for reuse if it's new
            if (activeTab !== 'gallery' && !guest) {
                await api.post('/signatures', {
                    signature_data: finalDataUrl,
                    type: activeTab === 'draw' ? 'drawn' : 'uploaded'
                });
            }

            onSave(finalDataUrl);
            onClose();
        } catch (error) {
            toast.error("Failed to save signature to gallery.");
            // Still proceed to use it in the document
            onSave(finalDataUrl);
            onClose();
        } finally {
            setIsLoading(false);
        }
    };

    const deleteSavedSignature = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        try {
            await api.delete(`/signatures/${id}`);
            setSavedSignatures(prev => prev.filter(s => s.id !== id));
            if (previewImage === savedSignatures.find(s => s.id === id)?.signature_data) {
                setPreviewImage(null);
                setIsEmpty(true);
            }
        } catch (error) {
            toast.error("Delete failed.");
        }
    };

    const tabLabel = (Icon: React.ComponentType<{ className?: string }>, text: string, count?: number) => (
        <span className="inline-flex items-center justify-center gap-1.5">
            <Icon className="h-3.5 w-3.5" />
            {text}
            {!!count && count > 0 && (
                <span className="rounded-full bg-brand-50 px-1.5 text-[11px] font-medium leading-4 text-brand-deep">{count}</span>
            )}
        </span>
    );

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
                        onClick={onClose}
                    />

                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="signature-modal-title"
                        initial={{ opacity: 0, scale: 0.97, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97, y: 12 }}
                        transition={{ duration: 0.18 }}
                        className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-y-auto rounded-2xl border border-line bg-white shadow-[0_24px_64px_-24px_rgba(29,29,39,0.35)]"
                    >
                        {/* Header & tabs */}
                        <div className="flex items-start gap-3.5 px-6 pt-6">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand">
                                <PenTool className="h-5 w-5" />
                            </span>
                            <div className="min-w-0 flex-1 pt-0.5">
                                <h2 id="signature-modal-title" className="text-base font-semibold leading-[22px] text-ink">
                                    {title}
                                </h2>
                                <p className="mt-0.5 text-[13px] leading-[18px] text-ink-3">
                                    {guest ? "Draw it or upload an image." : <>Draw it, upload an image, or pick one you&apos;ve saved.</>}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close"
                                className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-4 transition-colors hover:bg-soft hover:text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="px-6 pt-5">
                            <Segmented<SignatureTab>
                                full
                                value={activeTab}
                                onChange={(tab) => {
                                    setActiveTab(tab);
                                    setIsEmpty(tab === 'gallery' ? !previewImage : true);
                                }}
                                options={[
                                    { value: 'draw', label: tabLabel(PenTool, 'Draw') },
                                    { value: 'upload', label: tabLabel(Upload, 'Upload') },
                                    ...(guest ? [] : [{ value: 'gallery' as const, label: tabLabel(ImageIcon, 'Saved', savedSignatures.length) }]),
                                ]}
                            />
                        </div>

                        {/* Content */}
                        <div className="px-6 py-5">
                            {activeTab === 'draw' && (
                                <motion.div key="draw" {...tabFade} className="relative">
                                    <canvas
                                        ref={canvasRef}
                                        aria-label="Signature pad"
                                        className="h-56 w-full cursor-crosshair touch-none rounded-xl border border-dashed border-line-strong bg-soft transition-colors hover:border-brand-300"
                                    />
                                    <div aria-hidden className="pointer-events-none absolute inset-x-8 bottom-14 border-b border-line-strong" />
                                    {isEmpty && (
                                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-6">
                                            <p className="text-sm text-ink-4">Sign here with your mouse or finger</p>
                                        </div>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleClear}
                                        className="absolute bottom-3 right-3 inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-soft hover:text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15"
                                    >
                                        <RotateCcw className="h-3.5 w-3.5" /> Clear
                                    </button>
                                </motion.div>
                            )}

                            {activeTab === 'upload' && (
                                <motion.div key="upload" {...tabFade} className="w-full">
                                    {previewImage ? (
                                        <div className="relative flex h-56 w-full items-center justify-center rounded-xl border border-line bg-soft p-8">
                                            <img src={previewImage} alt="Your uploaded signature" className="max-h-full max-w-full object-contain" />
                                            <button
                                                type="button"
                                                aria-label="Remove image"
                                                title="Remove image"
                                                onClick={() => { setPreviewImage(null); setIsEmpty(true); }}
                                                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-3 transition-colors hover:bg-danger-bg hover:text-danger focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="flex h-56 w-full flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-soft text-center transition-colors hover:border-brand hover:bg-brand-50/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15"
                                        >
                                            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white text-ink-3">
                                                <Upload className="h-5 w-5" />
                                            </span>
                                            <span className="mt-3.5 text-[15px] font-semibold text-ink">Choose an image</span>
                                            <span className="mt-1 text-[13px] leading-[18px] text-ink-3">A PNG or JPG of your signature</span>
                                        </button>
                                    )}
                                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
                                </motion.div>
                            )}

                            {activeTab === 'gallery' && (
                                <motion.div key="gallery" {...tabFade} className="min-h-56 w-full">
                                    {savedSignatures.length > 0 ? (
                                        <div role="radiogroup" aria-label="Saved signatures" className="-m-1 grid max-h-[232px] grid-cols-2 gap-3 overflow-auto p-1">
                                            {savedSignatures.map(sig => {
                                                const selected = previewImage === sig.signature_data;
                                                return (
                                                    <div key={sig.id} className="group relative">
                                                        <button
                                                            type="button"
                                                            role="radio"
                                                            aria-checked={selected}
                                                            onClick={() => { setPreviewImage(sig.signature_data); setIsEmpty(false); }}
                                                            className={cn(
                                                                "flex h-28 w-full items-center justify-center rounded-xl border p-4 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15",
                                                                selected ? "border-brand bg-brand-50 ring-4 ring-brand/10" : "border-line bg-white hover:border-line-strong"
                                                            )}
                                                        >
                                                            <img src={sig.signature_data} alt="Saved signature" className="max-h-full max-w-full object-contain" />
                                                        </button>
                                                        {selected && (
                                                            <span className="pointer-events-none absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                                                                <Check className="h-3 w-3" strokeWidth={3} />
                                                            </span>
                                                        )}
                                                        <button
                                                            type="button"
                                                            aria-label="Delete saved signature"
                                                            title="Delete"
                                                            onClick={(e) => deleteSavedSignature(sig.id, e)}
                                                            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-white text-ink-3 opacity-0 transition-all hover:bg-danger-bg hover:text-danger focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 group-hover:opacity-100"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <EmptyState
                                            icon={ImageIcon}
                                            title="No saved signatures yet"
                                            body="Signatures you draw or upload are kept here so you can reuse them."
                                            className="h-56 justify-center rounded-xl border border-dashed border-line-strong py-0"
                                        />
                                    )}
                                </motion.div>
                            )}
                        </div>

                        <div className="flex items-center justify-end gap-2.5 border-t border-line px-6 py-4">
                            <Button onClick={onClose}>Cancel</Button>
                            <Button variant="primary" icon={Check} onClick={handleFinalSave} disabled={isEmpty} loading={isLoading}>
                                {confirmLabel}
                            </Button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
