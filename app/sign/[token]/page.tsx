"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { ArrowRight, Download, Loader2 } from "lucide-react";
import { apiAbsoluteUrl } from "@/app/lib/apiOrigin";
import type { Field } from "@/components/docsign/stamp";
import { Button } from "@/components/dashboard/ui";
import { Logo } from "@/components/dashboard/Sidebar";

const Opening = () => (
    <div role="status" aria-label="Opening the document" className="fixed inset-0 z-50 flex items-center justify-center bg-white">
        <Loader2 className="h-7 w-7 animate-spin text-brand-300" />
    </div>
);
const PdfEditor = dynamic(() => import("@/components/docsign/PdfEditor"), { ssr: false, loading: Opening });
const PdfPreview = dynamic(() => import("@/components/docsign/PdfPreview"), { ssr: false });

type Request = {
    receiver_name: string | null;
    user: { name: string };
    document: { id: string; name: string; metadata?: { html_content?: string; fields?: Field[] } | null };
};

/** Links made without naming a signer carry this name. Nobody should be greeted with it. */
const NO_NAME = "Anonymous Signer";

export default function GuestSignPage() {
    const { token } = useParams<{ token: string }>();
    const [request, setRequest] = useState<Request | null>(null);
    const [state, setState] = useState<"loading" | "welcome" | "signing" | "done" | "gone" | "failed">("loading");
    const [copy, setCopy] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    const file = apiAbsoluteUrl(`/api/sign/${encodeURIComponent(token)}/file`);

    useEffect(() => {
        let current = true;
        fetch(apiAbsoluteUrl(`/api/sign/${encodeURIComponent(token)}`), { credentials: "omit", headers: { Accept: "application/json" } })
            .then(async (res) => {
                if (res.status >= 400 && res.status < 500) return "gone" as const;
                if (!res.ok) throw new Error(String(res.status));
                const data = await res.json();
                if (current) setRequest(data.sign_request);
                return data.sign_request ? ("welcome" as const) : ("gone" as const);
            })
            .catch(() => "failed" as const)
            .then((next) => current && setState(next));
        return () => {
            current = false;
        };
    }, [token, attempt]);

    if (state === "loading") return <Opening />;

    if (state === "failed")
        return (
            <Page title="This page didn’t load">
                <p>Check your connection and try again.</p>
                <Button
                    variant="primary"
                    size="lg"
                    className="mt-8"
                    onClick={() => {
                        setState("loading");
                        setAttempt((n) => n + 1);
                    }}
                >
                    Try again
                </Button>
            </Page>
        );

    if (state === "gone" || !request)
        return (
            <Page title="This link has closed">
                <p>The document may already be signed, or the sender has taken it back. Ask them for a new link if you still need to sign.</p>
            </Page>
        );

    const sender = request.user.name;

    if (request.document.metadata?.html_content)
        return (
            <Page title="This one can’t be opened">
                <p>It was made in an older format. Ask {sender} to upload it as a PDF and send you a new link.</p>
            </Page>
        );

    if (state === "done")
        return (
            <Page title="Signed. All done.">
                <p>
                    {sender} has the signed copy of {request.document.name}. Keep one for yourself before you close this page.
                </p>
                {copy && (
                    <a href={copy} download={`${request.document.name.replace(/\.pdf$/i, "")}, signed.pdf`} className="mt-8 inline-flex h-[52px] items-center gap-2.5 rounded-[14px] bg-brand px-6 font-display text-[17px] font-medium text-white outline-none transition-colors hover:bg-brand-deep focus-visible:ring-4 focus-visible:ring-brand/25">
                        <Download className="h-5 w-5" />
                        Download my copy
                    </a>
                )}
            </Page>
        );

    if (state === "signing")
        return (
            <PdfEditor
                guestToken={token}
                documentId={request.document.id}
                pdfUrl={file}
                initialFields={request.document.metadata?.fields ?? []}
                title={request.document.name}
                subtitle={`From ${sender}`}
                onGuestSubmitted={(pdf) => {
                    setCopy(URL.createObjectURL(pdf));
                    setState("done");
                }}
                onClose={() => setState("welcome")}
            />
        );

    const name = request.receiver_name && request.receiver_name !== NO_NAME ? request.receiver_name.split(" ")[0] : null;

    return (
        <Page title={name ? `${name}, there’s something for you to sign.` : "There’s something for you to sign."} aside={<PdfPreview url={file} page={1} />}>
            <p>
                {sender} sent you <span className="break-words text-ink">{request.document.name}</span>. Read it, add your signature and send it back. You don’t need an account.
            </p>
            <Button variant="primary" size="lg" className="mt-9 h-[54px] rounded-[14px] px-6 text-[17px]" onClick={() => setState("signing")}>
                Read and sign
                <ArrowRight className="h-5 w-5" />
            </Button>
        </Page>
    );
}

function Page({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
    return (
        <div className={aside ? "min-h-dvh bg-white lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]" : "min-h-dvh bg-white"}>
            <div className="flex flex-col px-6 py-7 sm:px-12 lg:min-h-dvh lg:px-14">
                <Logo />
                <main data-rise className={aside ? "flex flex-1 flex-col justify-center pb-12 pt-16 lg:pb-24" : "flex min-h-[70dvh] flex-1 flex-col justify-center pb-24"}>
                    <h1 className="max-w-[560px] text-balance font-display text-[42px] font-medium leading-[46px] tracking-[-0.04em] text-ink sm:text-[54px] sm:leading-[58px]">{title}</h1>
                    <div className="mt-5 max-w-[480px] text-[18px] leading-[29px] text-ink-3">{children}</div>
                </main>
            </div>
            {aside && (
                <aside className="p-4 pt-0 lg:pt-4">
                    <div className="flex items-start justify-center overflow-hidden rounded-[32px] bg-soft px-6 pt-10 max-lg:max-h-[480px] sm:px-14 sm:pt-14 lg:h-[calc(100dvh-32px)]">
                        <div className="w-full max-w-[560px]">{aside}</div>
                    </div>
                </aside>
            )}
        </div>
    );
}
