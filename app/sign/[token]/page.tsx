"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
    Loader2,
    Check,
    User,
    ArrowRight,
    Lock,
    FileText,
    FileWarning,
    Link2Off,
    PenLine,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import dynamic from "next/dynamic";
import { apiAbsoluteUrl } from "@/app/lib/apiOrigin";
import { Button, Chip } from "@/components/dashboard/ui";
import { Logo } from "@/components/dashboard/Sidebar";

const PdfEditor = dynamic(() => import("@/components/docsign/PdfEditor"), {
    ssr: false,
    loading: () => (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-canvas">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
            <p className="mt-3 text-sm font-medium text-ink-2">Opening the document…</p>
        </div>
    ),
});

interface SignRequest {
    id: string;
    receiver_name: string;
    receiver_email: string;
    status: string;
    user: {
        id: string;
        name: string;
    };
    document: {
        id: string;
        name: string;
        metadata?: {
            html_content?: string;
            fields?: any[];
        };
    };
}

/** The backend stores this name on anonymous share links; don't greet people with it. */
const PLACEHOLDER_RECEIVER = "Anonymous Signer";

/** Page frame for everything except the editor: logo bar, centred content, small footer. */
function GuestShell({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col bg-canvas text-ink">
            <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
                <Logo />
                <Chip tone="gray" icon={Lock} className="border border-line bg-white">
                    Private link
                </Chip>
            </header>
            <main data-rise-group className="flex flex-1 items-center justify-center px-5 pb-12 pt-4 sm:px-8">{children}</main>
            <footer className="pb-8 text-center text-xs text-ink-4">Powered by Offerra DocSign</footer>
        </div>
    );
}

function StatusCard({
    icon: Icon,
    tone,
    title,
    children,
    footer,
}: {
    icon: React.ComponentType<{ className?: string }>;
    tone: string;
    title: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
}) {
    return (
        <div className="w-full max-w-[440px] rounded-2xl border border-line bg-white p-6 text-center sm:p-8">
            <span className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="h-[22px] w-[22px]" />
            </span>
            <h1 className="mt-4 text-xl font-semibold leading-7 tracking-[-0.015em] text-ink">{title}</h1>
            <p className="mx-auto mt-2 max-w-[340px] text-sm leading-[21px] text-ink-3">{children}</p>
            {footer}
        </div>
    );
}

export default function GuestSignPage() {
    const params = useParams();
    const token = params.token as string;

    const [loading, setLoading] = useState(true);
    const [signRequest, setSignRequest] = useState<SignRequest | null>(null);
    const [fileUrl, setFileUrl] = useState<string | null>(null);
    const [hasSigned, setHasSigned] = useState(false);
    const [view, setView] = useState<"welcome" | "sign">("welcome");
    const [pdfFields, setPdfFields] = useState<any[]>([]);
    const [legacyVirtual, setLegacyVirtual] = useState(false);

    useEffect(() => {
        const fetchRequest = async () => {
            try {
                const response = await fetch(apiAbsoluteUrl(`/api/sign/${encodeURIComponent(token)}`), {
                    credentials: "omit",
                });
                if (!response.ok) throw new Error("Request invalid or expired.");

                const data = await response.json();
                setSignRequest(data.sign_request);
                setPdfFields(data.sign_request.document.metadata?.fields || []);

                if (data.sign_request.document.metadata?.html_content) {
                    setLegacyVirtual(true);
                    setFileUrl(null);
                } else {
                    setLegacyVirtual(false);
                    setFileUrl(apiAbsoluteUrl(`/api/sign/${encodeURIComponent(token)}/file`));
                }
            } catch (err: any) {
                console.error(err);
                toast.error("Invalid or expired sign request.");
            } finally {
                setLoading(false);
            }
        };
        fetchRequest();
    }, [token]);

    const handleSignComplete = async () => {
        setHasSigned(true);
        setView("welcome");
        toast.success("Document signed successfully!");
    };

    if (loading) {
        return (
            <GuestShell>
                <div className="flex flex-col items-center" role="status">
                    <Loader2 className="h-6 w-6 animate-spin text-brand" />
                    <p className="mt-3 text-sm font-medium text-ink-2">Loading the signing request…</p>
                </div>
            </GuestShell>
        );
    }

    if (!signRequest) {
        return (
            <GuestShell>
                <StatusCard icon={Link2Off} tone="bg-danger-bg text-danger" title="This link doesn't work">
                    It may have expired, or the document has already been signed. Ask the sender for a new link.
                </StatusCard>
            </GuestShell>
        );
    }

    const sender = signRequest.user.name;

    if (legacyVirtual) {
        return (
            <GuestShell>
                <StatusCard icon={FileWarning} tone="bg-warn-bg text-warn" title="This document can't be opened">
                    It uses an older format that DocSign no longer supports. Ask{" "}
                    <span className="font-medium text-ink">{sender}</span> to upload it as a PDF and send you a new link.
                </StatusCard>
            </GuestShell>
        );
    }

    if (hasSigned) {
        return (
            <GuestShell>
                <motion.div initial={{ scale: 0.97, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex w-full justify-center">
                    <StatusCard
                        icon={Check}
                        tone="bg-ok-bg text-ok"
                        title="Document signed"
                        footer={
                            <Link
                                href="/"
                                className="group mt-6 flex items-center gap-3 rounded-xl border border-line bg-soft/60 p-3.5 text-left transition-colors hover:bg-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15"
                            >
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white">
                                    <img src="/logo.png" alt="" className="h-6 w-6 object-contain" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-[13px] leading-[18px] text-ink-3">Signed with</span>
                                    <span className="block text-sm font-semibold leading-5 text-ink">Offerra DocSign</span>
                                </span>
                                <ArrowRight className="h-4 w-4 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
                            </Link>
                        }
                    >
                        Thanks for signing <span className="font-medium text-ink">{signRequest.document.name}</span>.{" "}
                        {sender} can now see the signed copy in DocSign.
                    </StatusCard>
                </motion.div>
            </GuestShell>
        );
    }

    const receiver = signRequest.receiver_name && signRequest.receiver_name !== PLACEHOLDER_RECEIVER ? signRequest.receiver_name : null;

    return (
        <AnimatePresence mode="wait">
            {view === "welcome" ? (
                <motion.div
                    key="welcome"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.2 }}
                >
                    <GuestShell>
                        <div className="w-full max-w-[520px] rounded-2xl border border-line bg-white p-6 sm:p-8">
                            <Chip tone="blue" icon={PenLine}>
                                Signature request
                            </Chip>
                            <h1 className="mt-4 text-[28px] font-medium leading-[34px] tracking-[-0.025em] text-ink sm:text-[32px] sm:leading-[38px]">
                                {receiver ? `Hi ${receiver}, please review and sign` : "Please review and sign"}
                            </h1>
                            <p className="mt-2 text-sm leading-[21px] text-ink-3">
                                {sender} sent you a document. Fill in any fields, add your signature, then submit it.
                            </p>

                            <dl className="mt-6 divide-y divide-line rounded-xl border border-line">
                                <div className="flex items-center gap-3 px-4 py-3.5">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-soft text-ink-3">
                                        <User className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0">
                                        <dt className="text-[13px] leading-[18px] text-ink-3">From</dt>
                                        <dd className="truncate text-sm font-medium leading-5 text-ink">{sender}</dd>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 px-4 py-3.5">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-line bg-white text-danger">
                                        <FileText className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0">
                                        <dt className="text-[13px] leading-[18px] text-ink-3">Document</dt>
                                        <dd className="truncate text-sm font-medium leading-5 text-ink">{signRequest.document.name}</dd>
                                    </div>
                                </div>
                            </dl>

                            <Button variant="primary" size="lg" onClick={() => setView("sign")} className="mt-6 w-full focus-visible:ring-4 focus-visible:ring-brand/20">
                                Review document
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </GuestShell>
                </motion.div>
            ) : (
                <motion.div
                    key="sign"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                >
                    {fileUrl ? (
                        <PdfEditor
                            guestToken={token}
                            documentId={signRequest.document.id}
                            pdfUrl={fileUrl}
                            initialFields={pdfFields}
                            title={signRequest.document.name}
                            subtitle={`From ${sender}`}
                            onSaved={() => {}}
                            onGuestSubmitted={handleSignComplete}
                            onClose={() => setView("welcome")}
                        />
                    ) : (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-canvas">
                            <Loader2 className="h-6 w-6 animate-spin text-brand" />
                        </div>
                    )}
                </motion.div>
            )}
        </AnimatePresence>
    );
}
