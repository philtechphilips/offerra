"use client";

import { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { FileWarning, Loader2 } from "lucide-react";

const PDFJS_VERSION = "5.6.205";
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;

function authHeader() {
    try {
        const raw = localStorage.getItem("offerra-auth");
        const token = raw ? JSON.parse(raw)?.state?.token : null;
        return token ? { Authorization: `Bearer ${token}` } : undefined;
    } catch {
        return undefined;
    }
}

/** Renders one page of a PDF to fit its container's width. */
export default function PdfPreview({
    url,
    page,
    onPages,
}: {
    url: string;
    page: number;
    onPages?: (count: number) => void;
}) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
    const [state, setState] = useState<"loading" | "ready" | "error">("loading");
    const [width, setWidth] = useState(0);

    useEffect(() => {
        let cancelled = false;
        let loaded: PDFDocumentProxy | null = null;
        setState("loading");
        setPdf(null);
        const task = pdfjs.getDocument({ url, httpHeaders: authHeader() });
        task.promise
            .then((doc) => {
                if (cancelled) {
                    doc.destroy();
                    return;
                }
                loaded = doc;
                setPdf(doc);
                onPages?.(doc.numPages);
            })
            .catch(() => !cancelled && setState("error"));
        return () => {
            cancelled = true;
            task.destroy();
            loaded?.destroy();
        };
        // onPages is a callback from the parent; reloading on its identity is not wanted.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [url]);

    useEffect(() => {
        const el = wrapRef.current;
        if (!el) return;
        const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    useEffect(() => {
        if (!pdf || !width || !canvasRef.current) return;
        let cancelled = false;
        let renderTask: ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["render"]> | null = null;
        (async () => {
            try {
                const p = await pdf.getPage(Math.min(Math.max(1, page), pdf.numPages));
                if (cancelled || !canvasRef.current) return;
                const base = p.getViewport({ scale: 1 });
                const ratio = window.devicePixelRatio || 1;
                const viewport = p.getViewport({ scale: (width / base.width) * ratio });
                const canvas = canvasRef.current;
                canvas.width = Math.floor(viewport.width);
                canvas.height = Math.floor(viewport.height);
                canvas.style.width = `${width}px`;
                canvas.style.height = `${Math.floor(viewport.height / ratio)}px`;
                renderTask = p.render({ canvas, viewport });
                await renderTask.promise;
                if (!cancelled) setState("ready");
            } catch (err: any) {
                if (!cancelled && err?.name !== "RenderingCancelledException") setState("error");
            }
        })();
        return () => {
            cancelled = true;
            renderTask?.cancel();
        };
    }, [pdf, page, width]);

    return (
        <div ref={wrapRef} className="relative w-full">
            <canvas ref={canvasRef} className={state === "ready" ? "block rounded-lg bg-white shadow-[0_1px_2px_rgba(29,29,39,0.06)]" : "hidden"} />
            {state === "loading" && (
                <div className="flex aspect-[1/1.3] w-full items-center justify-center rounded-lg border border-line bg-white">
                    <Loader2 className="h-5 w-5 animate-spin text-ink-4" />
                </div>
            )}
            {state === "error" && (
                <div className="flex aspect-[1/1.3] w-full flex-col items-center justify-center gap-2 rounded-lg border border-line bg-white px-6 text-center">
                    <FileWarning className="h-5 w-5 text-ink-4" />
                    <p className="text-[13px] text-ink-3">Couldn&apos;t show a preview. You can still open it to sign.</p>
                </div>
            )}
        </div>
    );
}
