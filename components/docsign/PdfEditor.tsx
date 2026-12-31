"use client";

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { pdfjs } from "./pdf";
import SignaturePad from "signature_pad";
import {
    Check,
    Cloud,
    CloudOff,
    Download,
    Save,
    Send,
    Sparkles,
    PenTool,
    Trash2,
    ChevronLeft,
    Loader2,
    ZoomIn,
    ZoomOut,
    MousePointer2,
    Bold,
    Italic,
    Type as TypeIcon,
    Palette,
    Calendar,
    CheckSquare,
    Signature as SignatureIcon,
    Pencil,
    Stamp,
    CaseSensitive,
    Files,
    FileWarning,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { Button, Chip } from "@/components/dashboard/ui";
import SignatureModal from "./SignatureModal";
import { FACES, LINE_HEIGHT, TEXT_PADDING, cssFont, stamp, toBase64, uniqueFields, type Field, type Watermark } from "./stamp";

type Tool = 'hand' | 'text' | 'signature' | 'date' | 'checkbox' | 'initials' | 'drawing';

const DEFAULT_TEXT_FIELD: Partial<Field> = {
    fontSize: 14,
    fontFamily: 'Helvetica',
    color: '#000000',
    width: 200,
    height: 28,
    isBold: false,
    isItalic: false
};

const DEFAULT_SIG_FIELD: Partial<Field> = {
    width: 180,
    height: 60
};

/** Written out, so 03/04 can't be read as March or April. */
const readableDate = (date: Date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const today = () => readableDate(new Date());

const DEFAULT_CHECKBOX: Partial<Field> = {
    width: 24,
    height: 24,
    value: 'false'
};

const DEFAULT_INITIALS: Partial<Field> = {
    width: 60,
    height: 40
};

interface PdfEditorProps {
    documentId: string;
    pdfUrl: string;
    initialFields?: Field[];
    onSaved?: () => void;
    onClose?: () => void;
    guestToken?: string;
    /** Gets the finished PDF, so the signer can keep a copy. */
    onGuestSubmitted?: (pdf: Blob) => void;
    /** Shown in the top bar, e.g. the document's name. Defaults to "Fill & sign". */
    title?: string;
    /** Shown under the title, e.g. who sent it. Defaults to the page count. */
    subtitle?: string;
}

// Sub-component for individual page rendering
interface PdfPageProps {
    pdf: any;
    pageNumber: number;
    scale: number;
    fields: Field[];
    selectedFieldId: string | null;
    onFieldClick: (id: string) => void;
    onFieldRemove: (id: string, e?: React.MouseEvent) => void;
    onFieldUpdate: (id: string, updates: Partial<Field>) => void;
    onFieldPageMove: (id: string, clientX: number, clientY: number, grabX: number, grabY: number) => void;
    onCanvasClick: (page: number, x: number, y: number, ink?: Pick<Field, 'value' | 'width' | 'height'>) => void;
    onOpenSignature: (fieldId: string) => void;
    activeTool: Tool;
    canEditField: (field: Field) => boolean;
}

type ResizeHandle = 'nw' | 'ne' | 'se' | 'sw';

/** A text box as tall as its words, so nothing someone typed is hidden or cut off. */
function GrowingText({ field, scale, onHeight, ...props }: { field: Field; scale: number; onHeight: (height: number) => void } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
    const ref = useRef<HTMLTextAreaElement>(null);
    const report = useRef(onHeight);
    useEffect(() => {
        report.current = onHeight;
    });
    useEffect(() => {
        const box = ref.current;
        if (!box) return;
        box.style.height = "0px";
        const height = Math.max(field.fontSize * LINE_HEIGHT + TEXT_PADDING * 2, Math.round((box.scrollHeight / scale) * 2) / 2);
        box.style.height = "";
        if (Math.abs(height - field.height) > 1.5) report.current(height);
    }, [field.value, field.width, field.height, field.fontSize, field.fontFamily, field.isBold, field.isItalic, scale]);
    return <textarea ref={ref} {...props} />;
}

const PdfPage = React.memo(({ 
    pdf, 
    pageNumber, 
    scale, 
    fields, 
    selectedFieldId,
    onFieldClick,
    onFieldRemove,
    onFieldUpdate,
    onFieldPageMove,
    onCanvasClick,
    onOpenSignature,
    activeTool,
    canEditField
}: PdfPageProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const inkCanvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    /** Letting go after a drag also counts as a click, and that mustn't tick a checkbox. */
    const dragged = useRef(false);
    const [isRendered, setIsRendered] = useState(false);
    
    // Interaction state
    const [interaction, setInteraction] = useState<{
        id: string;
        type: 'move' | 'resize';
        handle?: ResizeHandle;
        startX: number;
        startY: number;
        startFieldX: number;
        startFieldY: number;
        startWidth: number;
        startHeight: number;
        /** From the middle of the field to where it was grabbed. */
        grabX: number;
        grabY: number;
    } | null>(null);

    // Freehand ink. Each stroke becomes its own field, exactly where it was drawn.
    const onInk = useRef(onCanvasClick);
    useEffect(() => {
        onInk.current = onCanvasClick;
    });
    useEffect(() => {
        const canvas = inkCanvasRef.current;
        if (!canvas || activeTool !== 'drawing') return;
        const ratio = Math.max(2, window.devicePixelRatio || 1);
        canvas.width = canvas.offsetWidth * ratio;
        canvas.height = canvas.offsetHeight * ratio;
        canvas.getContext("2d")?.scale(ratio, ratio);
        const pad = new SignaturePad(canvas, { minWidth: 1, maxWidth: 2.6, penColor: "rgb(14, 26, 60)" });
        pad.addEventListener("endStroke", () => {
            if (pad.isEmpty()) return;
            // Keep only the inked part, so a drawing never sits over the rest of the page.
            const points = pad.toData().flatMap((stroke) => stroke.points);
            const [w, h] = [canvas.offsetWidth, canvas.offsetHeight];
            const left = Math.max(0, Math.min(...points.map((p) => p.x)) - 6);
            const top = Math.max(0, Math.min(...points.map((p) => p.y)) - 6);
            const width = Math.min(w, Math.max(...points.map((p) => p.x)) + 6) - left;
            const height = Math.min(h, Math.max(...points.map((p) => p.y)) + 6) - top;
            const cut = document.createElement("canvas");
            cut.width = Math.ceil(width * ratio);
            cut.height = Math.ceil(height * ratio);
            cut.getContext("2d")?.drawImage(canvas, left * ratio, top * ratio, cut.width, cut.height, 0, 0, cut.width, cut.height);
            pad.clear();
            onInk.current(pageNumber, (left + width / 2) / w, (top + height / 2) / h, { value: cut.toDataURL(), width: width / scale, height: height / scale });
        });
        return () => pad.off();
    }, [activeTool, pageNumber, scale]);

    useEffect(() => {
        let renderTask: any = null;
        let isAborted = false;

        const render = async () => {
            if (!pdf || !canvasRef.current) return;
            
            try {
                const page = await pdf.getPage(pageNumber);
                if (isAborted) return;

                const viewport = page.getViewport({ scale });
                const canvas = canvasRef.current;
                const context = canvas.getContext("2d");

                if (!context) return;
                
                const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
                canvas.height = Math.floor(viewport.height * ratio);
                canvas.width = Math.floor(viewport.width * ratio);
                canvas.style.width = `${viewport.width}px`;
                canvas.style.height = `${viewport.height}px`;

                const renderContext = {
                    canvasContext: context,
                    viewport: viewport,
                    transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
                };

                renderTask = page.render(renderContext);
                await renderTask.promise;
                if (!isAborted) setIsRendered(true);
            } catch (err: any) {
                if (err.name === 'RenderingCancelledException' || isAborted) return;
                console.error(`Error rendering page ${pageNumber}:`, err);
            }
        };
        render();

        return () => {
            isAborted = true;
            if (renderTask) {
                renderTask.cancel();
            }
        };
    }, [pdf, pageNumber, scale]);

    const handleLocalClick = (e: React.MouseEvent) => {
        if (!canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        onCanvasClick(pageNumber, x, y);
    };

    const startInteraction = (id: string, type: 'move' | 'resize', e: React.PointerEvent, handle?: ResizeHandle) => {
        e.stopPropagation();
        onFieldClick(id);
        const field = fields.find(f => f.id === id);
        if (!field) return;
        if (!canEditField(field)) return;
        const rect = canvasRef.current?.getBoundingClientRect();

        dragged.current = false;
        setInteraction({
            id,
            type,
            handle,
            startX: e.clientX,
            startY: e.clientY,
            startFieldX: field.x,
            startFieldY: field.y,
            startWidth: field.width,
            startHeight: field.height,
            grabX: rect ? e.clientX - rect.left - field.x * rect.width : 0,
            grabY: rect ? e.clientY - rect.top - field.y * rect.height : 0,
        });
    };

    useEffect(() => {
        if (!interaction || !canvasRef.current) return;

        const handleMouseMove = (e: PointerEvent) => {
            if (!canvasRef.current) return;
            const rect = canvasRef.current.getBoundingClientRect();
            
            const dx = (e.clientX - interaction.startX);
            const dy = (e.clientY - interaction.startY);
            if (Math.hypot(dx, dy) > 3) dragged.current = true;
            if (!dragged.current) return;

            if (interaction.type === 'move') {
                onFieldPageMove(interaction.id, e.clientX, e.clientY, interaction.grabX, interaction.grabY);
            } else {
                if (!interaction.handle) return;

                const pageWidth = rect.width / scale;
                const pageHeight = rect.height / scale;

                const startCenterX = interaction.startFieldX * pageWidth;
                const startCenterY = interaction.startFieldY * pageHeight;

                let left = startCenterX - interaction.startWidth / 2;
                let right = startCenterX + interaction.startWidth / 2;
                let top = startCenterY - interaction.startHeight / 2;
                let bottom = startCenterY + interaction.startHeight / 2;

                const moveWest = interaction.handle.includes('w');
                const moveEast = interaction.handle.includes('e');
                const moveNorth = interaction.handle.includes('n');
                const moveSouth = interaction.handle.includes('s');

                const deltaX = dx / scale;
                const deltaY = dy / scale;

                if (moveWest) left += deltaX;
                if (moveEast) right += deltaX;
                if (moveNorth) top += deltaY;
                if (moveSouth) bottom += deltaY;

                const minWidth = 50;
                const minHeight = 20;

                if (right - left < minWidth) {
                    if (moveWest) left = right - minWidth;
                    else right = left + minWidth;
                }

                if (bottom - top < minHeight) {
                    if (moveNorth) top = bottom - minHeight;
                    else bottom = top + minHeight;
                }

                const centerX = (left + right) / 2;
                const centerY = (top + bottom) / 2;

                const clampedX = Math.max(0, Math.min(1, centerX / pageWidth));
                const clampedY = Math.max(0, Math.min(1, centerY / pageHeight));

                onFieldUpdate(interaction.id, {
                    x: clampedX,
                    y: clampedY,
                    width: right - left,
                    height: bottom - top,
                });
            }
        };

        const handleMouseUp = () => setInteraction(null);

        window.addEventListener('pointermove', handleMouseMove);
        window.addEventListener('pointerup', handleMouseUp);
        window.addEventListener('pointercancel', handleMouseUp);
        return () => {
            window.removeEventListener('pointermove', handleMouseMove);
            window.removeEventListener('pointerup', handleMouseUp);
            window.removeEventListener('pointercancel', handleMouseUp);
        };
    }, [interaction, scale, onFieldUpdate, onFieldPageMove]);

    return (
        <div
            ref={containerRef}
            data-page-number={pageNumber}
            className="relative mb-10 border border-line bg-white last:mb-0 pdf-page-container"
        >
            <div aria-hidden className="absolute -left-9 top-0 hidden text-[15px] leading-5 text-ink-4 sm:block">
                {pageNumber}
            </div>
            
            <canvas
                ref={canvasRef}
                onClick={handleLocalClick}
                className={cn(
                    "block bg-white",
                    activeTool === 'hand' ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"
                )}
            />

            {/* Ink Layer */}
            {activeTool === 'drawing' && (
                <canvas 
                    ref={inkCanvasRef}
                    className="absolute inset-0 z-40 h-full w-full cursor-crosshair touch-none"
                />
            )}

            {/* Interactive Overlays */}
            {fields.map(field => (
                <div
                    key={field.id}
                    onPointerDown={(e) => startInteraction(field.id, 'move', e)}
                    className={cn(
                        "group absolute touch-none",
                        selectedFieldId === field.id ? "z-30 rounded ring-2 ring-brand" : "z-20 rounded ring-1 ring-transparent hover:ring-brand-300",
                        !canEditField(field) && "opacity-80"
                    )}
                    style={{ 
                        left: `${field.x * 100}%`, 
                        top: `${field.y * 100}%`,
                        width: `${field.width * scale}px`,
                        height: `${field.height * scale}px`,
                        transform: 'translate(-50%, -50%)'
                    }}
                >
                    {field.type === 'text' || field.type === 'date' ? (
                        <div className="w-full h-full relative group/field">
                            <GrowingText
                                field={field}
                                scale={scale}
                                onHeight={(height) => {
                                    if (!canEditField(field)) return;
                                    const page = (canvasRef.current?.offsetHeight ?? 0) / scale;
                                    if (page) onFieldUpdate(field.id, { height, y: field.y + (height - field.height) / 2 / page });
                                }}
                                value={field.value}
                                onChange={(e) => {
                                    if (!canEditField(field)) return;
                                    onFieldUpdate(field.id, { value: e.target.value });
                                }}
                                onFocus={() => onFieldClick(field.id)}
                                onMouseDown={(e) => {
                                    if (activeTool === 'hand') {
                                        e.preventDefault();
                                    } else {
                                        e.stopPropagation();
                                    }
                                }}
                                onClick={(e) => {
                                    if (activeTool === 'hand') {
                                        e.preventDefault();
                                    } else {
                                        e.stopPropagation();
                                    }
                                }}
                                readOnly={activeTool === 'hand' || !canEditField(field)}
                                tabIndex={activeTool === 'hand' || !canEditField(field) ? -1 : 0}
                                spellCheck={false}
                                className={cn(
                                    "block h-full w-full resize-none overflow-hidden bg-transparent outline-none",
                                    activeTool === 'hand' && "pointer-events-none select-none",
                                    field.isBold && "font-bold",
                                    field.isItalic && "italic"
                                )}
                                style={{ 
                                    fontSize: `${field.fontSize * scale}px`,
                                    lineHeight: LINE_HEIGHT,
                                    padding: `${TEXT_PADDING * scale}px`,
                                    fontFamily: cssFont(field),
                                    color: field.color
                                }}
                                placeholder="Type here"
                            />
                            {field.type === 'date' && (
                                <div className="absolute right-1 top-1 opacity-0 transition-opacity group-hover/field:opacity-100 max-sm:opacity-100">
                                    <div className="relative">
                                        <Calendar className="h-4 w-4 text-brand" />
                                        <input
                                            type="date"
                                            aria-label="Pick a date"
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                            onChange={(e) => {
                                                if (!canEditField(field)) return;
                                                if (e.target.value) onFieldUpdate(field.id, { value: readableDate(new Date(`${e.target.value}T12:00`)) });
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : field.type === 'checkbox' ? (
                        <div
                            onClick={(e) => {
                                e.stopPropagation();
                                if (!canEditField(field) || dragged.current) return;
                                onFieldUpdate(field.id, { value: field.value === 'true' ? 'false' : 'true' });
                            }}
                            className={cn(
                                "flex h-full w-full cursor-pointer items-center justify-center border transition-colors",
                                field.value === 'true' ? "border-brand bg-brand" : "border-line-strong bg-white hover:bg-soft"
                            )}
                        >
                            {field.value === 'true' && <Check className="aspect-square h-[70%] w-auto text-white" strokeWidth={3} />}
                        </div>
                    ) : field.type === 'initials' ? (
                        <div
                            className={cn(
                                "w-full h-full flex items-center justify-center overflow-hidden rounded",
                                !field.value && "border border-dashed border-brand-300 bg-brand-50/60"
                            )}
                        >
                            {field.value ? (
                                <img src={field.value} alt="Initials" className="pointer-events-none h-full w-full object-contain" />
                            ) : (
                                <span className="truncate px-1 text-[11px] font-medium text-brand">Initials</span>
                            )}
                        </div>
                    ) : field.type === 'signature' ? (
                        <div 
                            className="flex h-full w-full items-center justify-center"
                            onClick={(e) => { 
                                if (!canEditField(field)) return;
                                if (!field.value) onOpenSignature(field.id);
                            }}
                        >
                            {field.value ? (
                                <img src={field.value} alt="Signature" className="pointer-events-none h-full w-full object-contain" />
                            ) : (
                                <div className="flex w-full h-full cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-lg border border-dashed border-brand-300 bg-brand-50/60 px-2 text-brand">
                                    <PenTool className="h-3.5 w-3.5 shrink-0" />
                                    <span className="truncate text-[15px] font-medium">Sign here</span>
                                </div>
                            )}
                        </div>
                    ) : field.type === 'drawing' ? (
                        <div className="w-full h-full pointer-events-none">
                             <img src={field.value} alt="Drawing" className="h-full w-full object-contain" />
                        </div>
                    ) : (
                        <div className="w-full h-full" />
                    )}

                    {/* Resize handles */}
                    {selectedFieldId === field.id && canEditField(field) && (
                        <>
                            <div
                                onPointerDown={(e) => startInteraction(field.id, 'resize', e, 'nw')}
                                className="absolute -top-1 -left-1 h-3 w-3 bg-brand rounded-full cursor-nwse-resize border-2 border-white z-40"
                            />
                            <div
                                onPointerDown={(e) => startInteraction(field.id, 'resize', e, 'ne')}
                                className="absolute -top-1 -right-1 h-3 w-3 bg-brand rounded-full cursor-nesw-resize border-2 border-white z-40"
                            />
                            <div
                                onPointerDown={(e) => startInteraction(field.id, 'resize', e, 'se')}
                                className="absolute -bottom-1 -right-1 h-3 w-3 bg-brand rounded-full cursor-nwse-resize border-2 border-white z-40"
                            />
                            <div
                                onPointerDown={(e) => startInteraction(field.id, 'resize', e, 'sw')}
                                className="absolute -bottom-1 -left-1 h-3 w-3 bg-brand rounded-full cursor-nesw-resize border-2 border-white z-40"
                            />
                        </>
                    )}

                    {/* Delete button */}
                    <button
                        type="button"
                        aria-label="Remove field"
                        title="Remove field"
                        onClick={(e) => {
                            if (!canEditField(field)) return;
                            onFieldRemove(field.id, e);
                        }}
                        className={cn(
                            "absolute -top-3 -right-3 z-40 h-6 w-6 bg-danger text-white rounded-full flex items-center justify-center transition-all",
                            selectedFieldId === field.id && canEditField(field) ? "opacity-100 scale-100" : "pointer-events-none opacity-0 scale-50"
                        )}
                    >
                        <Trash2 className="h-3 w-3" />
                    </button>
                </div>
            ))}
        </div>
    );
});

PdfPage.displayName = "PdfPage";

// Simple Tooltip Component
const Tooltip = ({ children, content }: { children: React.ReactNode, content: string }) => (
    <div className="group relative flex items-center">
        {children}
        <div
            aria-hidden
            className="pointer-events-none absolute left-full z-50 ml-2.5 whitespace-nowrap rounded-lg bg-night px-2.5 py-1.5 text-xs font-medium leading-4 text-white opacity-0 transition-opacity group-hover:opacity-100 group-has-[:focus-visible]:opacity-100"
        >
            {content}
        </div>
    </div>
);

/** The placement tools in the left rail, in order. */
const PLACE_TOOLS: { id: Tool; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'text', label: 'Text', hint: 'Tap where the text goes', icon: TypeIcon },
    { id: 'signature', label: 'Signature', hint: 'Tap where you want to sign', icon: SignatureIcon },
    { id: 'date', label: 'Date', hint: 'Tap where the date goes', icon: Calendar },
    { id: 'checkbox', label: 'Checkbox', hint: 'Tap where the tick goes', icon: CheckSquare },
    { id: 'initials', label: 'Initials', hint: 'Tap where your initials go', icon: CaseSensitive },
    { id: 'drawing', label: 'Draw', hint: 'Draw anywhere on the page', icon: Pencil },
];

const railButton = (active: boolean) =>
    cn(
        "relative flex h-10 w-10 items-center justify-center rounded-[10px] transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15",
        active ? "bg-brand-50 text-brand" : "text-ink-3 hover:bg-soft hover:text-ink"
    );

const darkButton =
    "flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:opacity-30";

export default function PdfEditor({ documentId, pdfUrl, initialFields = [], onSaved, onClose, guestToken, onGuestSubmitted, title, subtitle }: PdfEditorProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastSavedFieldsRef = useRef<string>(JSON.stringify(initialFields || []));
    
    const currentActor: 'owner' | 'guest' = guestToken ? 'guest' : 'owner';
    const [pdf, setPdf] = useState<any>(null);
    const [numPages, setNumPages] = useState(0);
    const [fields, setFields] = useState<Field[]>(
        uniqueFields(initialFields || []).map((field) => ({
            ...field,
            owner_type: field.owner_type ?? 'owner',
        }))
    );
    const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
    const [scale, setScale] = useState(1.25);
    const [isSaving, setIsSaving] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [isAutofilling, setIsAutofilling] = useState(false);
    const [showSignatureModal, setShowSignatureModal] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const [activeTool, setActiveTool] = useState<Tool>(guestToken ? 'signature' : 'hand'); // someone sent a link came here to sign
    const [watermark, setWatermark] = useState<Watermark>(null);
    const [autoSaveState, setAutoSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
    const [lastAutoSavedAt, setLastAutoSavedAt] = useState<Date | null>(null);
    const [changeVersion, setChangeVersion] = useState(0);

    const selectedField = useMemo(() => fields.find(f => f.id === selectedFieldId), [fields, selectedFieldId]);
    const canEditField = useCallback(
        (field?: Field | null) => {
            if (!field) return false;
            return (field.owner_type ?? 'owner') === currentActor;
        },
        [currentActor]
    );

    const markDirty = useCallback(() => {
        setChangeVersion(prev => prev + 1);
    }, []);

    // Initial load
    useEffect(() => {
        const loadPdf = async () => {
            try {
                const authStorage = typeof window !== 'undefined' ? localStorage.getItem('offerra-auth') : null;
                const token = authStorage ? JSON.parse(authStorage).state?.token : null;
                
                const loadingTask = pdfjs.getDocument({
                    url: pdfUrl,
                    httpHeaders: token ? { Authorization: `Bearer ${token}` } : undefined
                });
                const pdfDoc = await loadingTask.promise;
                // Start with the whole width in view, so a phone doesn't open on a corner of the page.
                const view = (await pdfDoc.getPage(1)).getViewport({ scale: 1 });
                const room = (containerRef.current?.clientWidth ?? 900) - (window.innerWidth < 640 ? 28 : 120);
                setScale(Math.max(0.4, Math.min(1.4, room / view.width)));
                setPdf(pdfDoc);
                setNumPages(pdfDoc.numPages);
                setIsLoaded(true);
            } catch (error) {
                console.error("Error loading PDF:", error);
                setLoadFailed(true);
                toast.error("The PDF didn’t open.");
            }
        };
        loadPdf();
    }, [pdfUrl]);

    const handleCanvasClick = (page: number, x: number, y: number, ink?: Pick<Field, 'value' | 'width' | 'height'>) => {
        if (activeTool === 'hand') {
            setSelectedFieldId(null);
            return;
        }

        const id = Math.random().toString(36).substr(2, 9);
        let newField: Field;

        if (activeTool === 'text') {
            newField = { id, type: 'text', x, y, value: '', page, ...DEFAULT_TEXT_FIELD as any };
        } else if (activeTool === 'date') {
            newField = { id, type: 'date', x, y, value: today(), page, ...DEFAULT_TEXT_FIELD as any };
        } else if (activeTool === 'signature') {
            newField = { id, type: 'signature', x, y, value: '', page, ...DEFAULT_SIG_FIELD as any };
        } else if (activeTool === 'checkbox') {
            newField = { id, type: 'checkbox', x, y, value: 'false', page, ...DEFAULT_CHECKBOX as any };
        } else if (activeTool === 'initials') {
            newField = { id, type: 'initials', x, y, value: '', page, ...DEFAULT_INITIALS as any };
        } else if (activeTool === 'drawing') {
            if (!ink) return;
            newField = { id, type: 'drawing', x, y, page, ...ink } as any;
        } else {
            return;
        }

        newField.owner_type = currentActor;
        setFields([...fields, newField]);
        markDirty();
        if (activeTool === 'drawing') return; // keep the pen in hand for the next stroke
        setSelectedFieldId(id);
        if (activeTool === 'signature' || activeTool === 'initials') setShowSignatureModal(true);
        setActiveTool('hand');
    };

    const updateField = useCallback((id: string, updates: Partial<Field>) => {
        setFields(prev =>
            prev.map(f => {
                if (f.id !== id) return f;
                if (!canEditField(f)) return f;
                return { ...f, ...updates };
            })
        );
        markDirty();
    }, [markDirty, canEditField]);

    const handleFieldPageMove = useCallback((id: string, clientX: number, clientY: number, grabX: number, grabY: number) => {
        const elements = document.elementsFromPoint(clientX, clientY);
        const pageContainer = elements.find(el => el.classList.contains('pdf-page-container')) as HTMLElement;
        
        if (pageContainer) {
            const pageNum = parseInt(pageContainer.getAttribute('data-page-number') || '1');
            const canvas = pageContainer.querySelector('canvas');
            if (!canvas) return;
            const canvasRect = canvas.getBoundingClientRect();

            const x = (clientX - grabX - canvasRect.left) / canvasRect.width;
            const y = (clientY - grabY - canvasRect.top) / canvasRect.height;

            setFields(prev => prev.map(f => {
                if (f.id !== id) return f;
                if (!canEditField(f)) return f;
                return {
                    ...f,
                    page: pageNum,
                    x: Math.max(0, Math.min(1, x)),
                    y: Math.max(0, Math.min(1, y))
                };
            }));
            markDirty();
        }
    }, [markDirty, canEditField]);

    // Arrow Key Nudging
    useEffect(() => {
        if (!selectedFieldId) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            const isTyping = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
            if (isTyping && !e.metaKey && !e.ctrlKey) return;

            const step = e.shiftKey ? 0.01 : 0.001; 
            let dx = 0; let dy = 0;

            if (e.key === 'ArrowUp') dy = -step;
            else if (e.key === 'ArrowDown') dy = step;
            else if (e.key === 'ArrowLeft') dx = -step;
            else if (e.key === 'ArrowRight') dx = step;

            if (dx !== 0 || dy !== 0) {
                const field = fields.find(f => f.id === selectedFieldId);
                if (field) {
                    if (!canEditField(field)) return;
                    e.preventDefault();
                    updateField(selectedFieldId, { 
                        x: Math.max(0, Math.min(1, field.x + dx)), 
                        y: Math.max(0, Math.min(1, field.y + dy)) 
                    });
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedFieldId, fields, updateField, canEditField]);

    const handleSignatureSave = (dataUrl: string) => {
        if (!selectedFieldId) return;
        const target = fields.find((f) => f.id === selectedFieldId);
        if (!canEditField(target)) return;
        updateField(selectedFieldId, { value: dataUrl });
    };

    const handleAutofill = async () => {
        if (!pdf) return;
        setIsAutofilling(true);
        const tid = toast.loading("Reading the document…");
        
        try {
            // 1. Extract all text from the PDF to provide context to the AI
            const allLabels: string[] = [];
            for (let i = 1; i <= numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                textContent.items.forEach((item: any) => {
                    const text = item.str.trim();
                    if (text.length > 2 && text.length < 50) allLabels.push(text);
                });
            }

            // 2. Send labels to AI for semantic mapping
            const res = await api.post('/documents/intelligent-autofill', {
                labels: Array.from(new Set(allLabels)) // Unique labels only
            });
            const { mapping, default_signature } = res.data; 
            
            const newFieldsToAdd: Field[] = [];
            
            // 3. Apply the mapping back to the PDF's spatial locations
            for (let i = 1; i <= numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                const viewport = page.getViewport({ scale: 1 });

                for (const item of textContent.items as any[]) {
                    const str = item.str.trim();
                    const value = mapping[str];

                    if (value) {
                        const kind = value === '[SIGNATURE]' ? 'signature' : value === '[DATE]' ? 'date' : 'text';
                        const defaults = kind === 'signature' ? DEFAULT_SIG_FIELD : DEFAULT_TEXT_FIELD;
                        const labelLeft = item.transform[4];
                        const labelRight = labelLeft + (item.width || 0);
                        const baseline = viewport.height - item.transform[5];
                        // "Name:" is answered beside the label. A label under a signing line is answered above it.
                        const above = kind !== 'text' && !/[:_]\s*$/.test(item.str);
                        const fontSize = Math.min(14, Math.max(9, Math.round(item.height || 12)));
                        const height = kind === 'signature' ? defaults.height! : fontSize * LINE_HEIGHT + TEXT_PADDING * 2;
                        const left = above ? labelLeft - TEXT_PADDING : labelRight + 6;
                        const width = Math.max(60, Math.min(defaults.width!, viewport.width - left - 16));
                        const bottom = above ? baseline - fontSize - 6 : baseline + fontSize * 0.28 + TEXT_PADDING;
                        const x = (left + width / 2) / viewport.width;
                        const y = (bottom - height / 2) / viewport.height;

                        const alreadyAdded = [...fields, ...newFieldsToAdd].some((f) => f.page === i && Math.abs(f.x - x) < 0.1 && Math.abs(f.y - y) < 0.025);

                        if (!alreadyAdded) {
                            newFieldsToAdd.push({
                                ...(defaults as any),
                                id: Math.random().toString(36).slice(2, 11),
                                type: kind,
                                x,
                                y,
                                width,
                                height,
                                fontSize,
                                value: kind === 'date' ? today() : kind === 'signature' ? default_signature || '' : value,
                                page: i,
                                owner_type: currentActor,
                            });
                        }
                    }
                }
            }

            if (newFieldsToAdd.length > 0) {
                setFields(prev => [...prev, ...newFieldsToAdd]);
                toast.success(`Filled in ${newFieldsToAdd.length} ${newFieldsToAdd.length === 1 ? "field" : "fields"}. Check them before you sign.`, { id: tid });
            } else {
                toast.info("Nothing here that Offerra knows the answer to.", { id: tid });
            }
        } catch (error) {
            console.error(error);
            toast.error("That didn’t work. Try again in a moment.", { id: tid });
        } finally {
            setIsAutofilling(false);
        }
    };

    const saveDocument = async (showToast = true, closeEditor = false, finalize = false) => {
        setIsSaving(true);
        const isGuestFinalSubmit = Boolean(guestToken && finalize);
        const tid = showToast
            ? toast.loading(isGuestFinalSubmit ? "Sending it back…" : "Saving…")
            : null;
        try {
            const { data } = await api.get(pdfUrl, { responseType: 'arraybuffer' });
            const bytes = await stamp(data, fields, watermark);
            const base64 = toBase64(bytes);

            const endpoint = guestToken ? `/sign/${guestToken}` : `/documents/${documentId}/save-signed`;

            await api.post(endpoint, { 
                pdf_base64: base64, 
                fields: fields,
                field_data: fields.reduce((acc, f) => ({ ...acc, [f.id]: f.value }), {}),
                finalize,
            });
            lastSavedFieldsRef.current = JSON.stringify(fields);
            if (showToast && tid) {
                toast.success(
                    isGuestFinalSubmit ? "Signed and sent." : "Saved.",
                    { id: tid }
                );
            }
            if (!showToast) {
                setAutoSaveState('saved');
                setLastAutoSavedAt(new Date());
            }
            if (!guestToken && onSaved) onSaved();
            if (isGuestFinalSubmit) onGuestSubmitted?.(new Blob([bytes as BlobPart], { type: "application/pdf" }));
            if (closeEditor && onClose) onClose();
        } catch (error: any) {
            console.error("Save error:", error);
            if (showToast && tid) {
                toast.error(error?.response ? 'It didn’t save. Try again.' : error?.message || 'It didn’t save. Try again.', { id: tid });
            } else {
                setAutoSaveState('error');
                toast.error("That change didn’t save. Check your connection.");
            }
        } finally {
            setIsSaving(false);
        }
    };

    // Global autosave: any field mutation triggers debounced save.
    useEffect(() => {
        if (!isLoaded) return;
        if (isSaving || isDownloading || isAutofilling) return;

        const currentFieldsHash = JSON.stringify(fields);
        if (currentFieldsHash === lastSavedFieldsRef.current) return;

        setAutoSaveState('saving');

        if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = setTimeout(() => {
            void saveDocument(false, false);
        }, 900);

        return () => {
            if (autoSaveTimerRef.current) {
                clearTimeout(autoSaveTimerRef.current);
            }
        };
    }, [changeVersion, fields, isLoaded, isSaving, isDownloading, isAutofilling]);

    const downloadDocument = async () => {
        setIsDownloading(true);
        const tid = toast.loading("Getting it ready…");
        try {
            const { data } = await api.get(pdfUrl, { responseType: 'arraybuffer' });
            const bytes = await stamp(data, fields, watermark);
            const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `${(title || "document").replace(/\.pdf$/i, "")}.pdf`;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(url);
            toast.success("Downloaded.", { id: tid });
        } catch (error: any) {
            console.error("Download error:", error);
            toast.error(error?.response ? 'The download didn’t work. Try again.' : error?.message || 'The download didn’t work. Try again.', { id: tid });
        } finally {
            setIsDownloading(false);
        }
    };

    const activePlaceTool = PLACE_TOOLS.find((t) => t.id === activeTool);
    const showTextToolbar = !!selectedField && selectedField.type === 'text' && canEditField(selectedField);
    const savedTime = lastAutoSavedAt ? lastAutoSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
    const pagesLabel = numPages ? `${numPages} ${numPages === 1 ? 'page' : 'pages'}` : null;
    const watermarkLabel = watermark === 'DRAFT' ? 'Draft' : watermark === 'CONFIDENTIAL' ? 'Confidential' : null;
    const isInitialsField = selectedField?.type === 'initials';

    return (
        <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-canvas font-sans">
            {/* Top bar */}
            <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-line bg-white px-3 sm:gap-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={guestToken ? "Back" : "Back to documents"}
                        title="Back"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-line text-ink-2 transition-colors hover:bg-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    <div className="hidden min-w-0 sm:block">
                        <p className="truncate text-[15px] font-semibold leading-5 text-ink">{title || "Fill & sign"}</p>
                        <p className="truncate text-xs leading-4 text-ink-3">{subtitle || pagesLabel || (loadFailed ? "The PDF didn't load" : "Loading document…")}</p>
                    </div>
                    <div role="status" aria-live="polite" className="shrink-0">
                        {autoSaveState === 'saving' && (
                            <Chip tone="amber" dot>
                                <span className="sr-only sm:not-sr-only">Saving…</span>
                            </Chip>
                        )}
                        {autoSaveState === 'saved' && (
                            <Chip tone="green" icon={Check}>
                                <span className="sr-only sm:not-sr-only">{savedTime ? `Saved ${savedTime}` : 'Saved'}</span>
                            </Chip>
                        )}
                        {autoSaveState === 'error' && (
                            <Chip tone="red" icon={CloudOff}>
                                <span className="sr-only sm:not-sr-only">Couldn&apos;t save</span>
                            </Chip>
                        )}
                        {autoSaveState === 'idle' && (
                            <Chip tone="gray" icon={Cloud}>
                                <span className="sr-only sm:not-sr-only">Autosave on</span>
                            </Chip>
                        )}
                    </div>
                    {watermarkLabel && (
                        <Chip tone="amber" icon={Stamp} className="hidden xl:inline-flex">
                            {watermarkLabel} watermark
                        </Chip>
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {/* AI fill needs an account (a guest's 401 would bounce them to /login) */}
                    {!guestToken && (
                        <Button
                            size="sm"
                            icon={Sparkles}
                            onClick={handleAutofill}
                            loading={isAutofilling}
                            aria-label="Fill with AI"
                            title="Fill with AI"
                            className="[&>svg]:text-brand"
                        >
                            <span className="hidden md:inline">Fill with AI</span>
                        </Button>
                    )}
                    <Button
                        size="sm"
                        icon={Download}
                        onClick={downloadDocument}
                        loading={isDownloading}
                        aria-label="Download"
                        title="Download"
                    >
                        <span className="hidden md:inline">Download</span>
                    </Button>
                    <Button
                        size="sm"
                        variant={guestToken ? "secondary" : "primary"}
                        icon={Save}
                        onClick={() => saveDocument(true, false)}
                        loading={isSaving}
                        aria-label={guestToken ? "Save draft" : "Save"}
                        title={guestToken ? "Save draft" : "Save"}
                    >
                        <span className={guestToken ? "hidden md:inline" : "hidden sm:inline"}>{guestToken ? "Save draft" : "Save"}</span>
                    </Button>
                    {guestToken && (
                        <Button
                            size="sm"
                            variant="primary"
                            icon={Send}
                            onClick={() => {
                                if (!fields.some((f) => canEditField(f) && f.type === "signature" && f.value)) return toast.error("Add your signature first. It’s the third tool on the left.");
                                saveDocument(true, false, true);
                            }}
                            loading={isSaving}
                        >
                            Sign and send
                        </Button>
                    )}
                </div>
            </header>

            {/* Main editor area */}
            <div className="flex min-h-0 flex-1 overflow-hidden">
                {/* Tool rail */}
                <nav aria-label="Tools" className="flex w-14 shrink-0 flex-col items-center gap-1.5 border-r border-line bg-white py-4 sm:w-16">
                    <Tooltip content="Select and move">
                        <button
                            type="button"
                            onClick={() => setActiveTool('hand')}
                            aria-label="Select and move"
                            aria-pressed={activeTool === 'hand'}
                            className={railButton(activeTool === 'hand')}
                        >
                            <MousePointer2 className="h-[18px] w-[18px]" />
                        </button>
                    </Tooltip>

                    <span aria-hidden className="my-1.5 h-px w-8 bg-line" />

                    {PLACE_TOOLS.map((tool) => {
                        const label = tool.id === 'drawing' ? 'Draw' : `Add ${tool.label.toLowerCase()}`;
                        return (
                            <Tooltip key={tool.id} content={label}>
                                <button
                                    type="button"
                                    onClick={() => setActiveTool(tool.id)}
                                    aria-label={label}
                                    aria-pressed={activeTool === tool.id}
                                    className={railButton(activeTool === tool.id)}
                                >
                                    <tool.icon className="h-[18px] w-[18px]" />
                                </button>
                            </Tooltip>
                        );
                    })}

                    <div className="mt-auto flex flex-col items-center gap-1.5">
                        <Tooltip content={`Watermark: ${watermarkLabel ?? 'off'}`}>
                            <button
                                type="button"
                                onClick={() => {
                                    if (!watermark) setWatermark('DRAFT');
                                    else if (watermark === 'DRAFT') setWatermark('CONFIDENTIAL');
                                    else setWatermark(null);
                                }}
                                aria-label={`Watermark: ${watermarkLabel ?? 'off'}`}
                                className={cn(railButton(false), watermark && "bg-warn-bg text-warn hover:bg-warn-bg hover:text-warn")}
                            >
                                <Stamp className="h-[18px] w-[18px]" />
                                {watermark && <span aria-hidden className="absolute right-1 top-1 h-2 w-2 rounded-full border-2 border-warn-bg bg-warn" />}
                            </button>
                        </Tooltip>

                    </div>
                </nav>

                <div className="relative min-w-0 flex-1">
                    <div className="absolute inset-0 overflow-auto scroll-smooth bg-soft px-3 pb-28 pt-16 sm:px-14 custom-scrollbar" ref={containerRef}>
                        <div className="flex flex-col items-center min-w-max">
                            {Array.from({ length: numPages }, (_, i) => i + 1).map(pageNum => (
                                <PdfPage
                                    key={pageNum}
                                    pdf={pdf}
                                    pageNumber={pageNum}
                                    scale={scale}
                                    fields={fields.filter(f => f.page === pageNum)}
                                    selectedFieldId={selectedFieldId}
                                    onFieldClick={setSelectedFieldId}
                                    onFieldRemove={(id, e) => {
                                        e?.stopPropagation();
                                        setFields(prev => {
                                            const target = prev.find((f) => f.id === id);
                                            if (!canEditField(target)) return prev;
                                            return prev.filter(f => f.id !== id);
                                        });
                                        markDirty();
                                    }}
                                    onFieldUpdate={updateField}
                                    onFieldPageMove={handleFieldPageMove}
                                    onCanvasClick={handleCanvasClick}
                                    onOpenSignature={(id) => { setSelectedFieldId(id); setShowSignatureModal(true); }}
                                    activeTool={activeTool}
                                    canEditField={canEditField}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Loading and error states */}
                    {!isLoaded && (
                        <div className="absolute inset-0 flex items-center justify-center p-6">
                            {loadFailed ? (
                                <div className="flex max-w-sm flex-col items-center rounded-2xl border border-line bg-white px-8 py-8 text-center">
                                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-danger-bg text-danger">
                                        <FileWarning className="h-5 w-5" />
                                    </span>
                                    <div className="mt-3.5 text-[15px] font-semibold text-ink">Couldn&apos;t open this PDF</div>
                                    <p className="mt-1.5 text-[13px] leading-5 text-ink-3">The file didn&apos;t load. Go back and try opening it again.</p>
                                    {onClose && (
                                        <Button className="mt-4" icon={ChevronLeft} onClick={onClose}>
                                            Go back
                                        </Button>
                                    )}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center">
                                    <Loader2 className="h-6 w-6 animate-spin text-brand" />
                                    <p className="mt-3 text-sm font-medium text-ink-2">Loading document…</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Floating: text formatting and the active tool's hint */}
                    <div className="pointer-events-none absolute inset-x-0 top-3 z-40 flex flex-col items-center gap-2 px-3">
                        {showTextToolbar && selectedField && (
                            <div
                                role="toolbar"
                                aria-label="Text formatting"
                                className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl bg-night p-1.5"
                            >
                                <label className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg pl-2 pr-1 text-white/60 transition-colors hover:bg-white/10">
                                    <TypeIcon className="h-3.5 w-3.5" />
                                    <span className="sr-only">Font size</span>
                                    <select
                                        value={selectedField.fontSize}
                                        onChange={(e) => updateField(selectedField.id, { fontSize: Number(e.target.value) })}
                                        className="cursor-pointer bg-transparent font-mono text-xs font-medium text-white outline-none"
                                    >
                                        {[8, 10, 12, 14, 16, 18, 20, 24, 32].map(s => <option key={s} value={s} className="bg-night text-white">{s}px</option>)}
                                    </select>
                                </label>

                                <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-white/15" />

                                <button
                                    type="button"
                                    onClick={() => updateField(selectedField.id, { isBold: !selectedField.isBold })}
                                    aria-label="Bold"
                                    aria-pressed={selectedField.isBold}
                                    title="Bold"
                                    className={cn(darkButton, "shrink-0", selectedField.isBold && "bg-brand text-white hover:bg-brand")}
                                >
                                    <Bold className="h-3.5 w-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => updateField(selectedField.id, { isItalic: !selectedField.isItalic })}
                                    aria-label="Italic"
                                    aria-pressed={selectedField.isItalic}
                                    title="Italic"
                                    className={cn(darkButton, "shrink-0", selectedField.isItalic && "bg-brand text-white hover:bg-brand")}
                                >
                                    <Italic className="h-3.5 w-3.5" />
                                </button>

                                <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-white/15" />

                                <label className="flex h-8 shrink-0 cursor-pointer items-center rounded-lg px-2 transition-colors hover:bg-white/10">
                                    <span className="sr-only">Font</span>
                                    <select
                                        value={FACES[selectedField.fontFamily] ? selectedField.fontFamily : 'Helvetica'}
                                        onChange={(e) => updateField(selectedField.id, { fontFamily: e.target.value })}
                                        className="max-w-[150px] cursor-pointer bg-transparent text-[13px] font-medium text-white outline-none"
                                    >
                                        {Object.entries(FACES).map(([id, face]) => (
                                            <option key={id} value={id} className="bg-night text-white">
                                                {face.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-white/15" />

                                <label className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-white/60 transition-colors hover:bg-white/10" title="Text colour">
                                    <Palette className="h-3.5 w-3.5" />
                                    <span className="sr-only">Text colour</span>
                                    <input
                                        type="color"
                                        value={selectedField.color}
                                        onChange={(e) => updateField(selectedField.id, { color: e.target.value })}
                                        className="h-5 w-5 cursor-pointer rounded-md border-none bg-transparent"
                                    />
                                </label>
                            </div>
                        )}

                        {activePlaceTool && (
                            <div
                                role="status"
                                className="pointer-events-auto flex max-w-full items-center gap-2 rounded-xl border border-line-strong bg-white py-1 pl-3.5 pr-1 text-[15px] leading-[22px] text-ink-2"
                            >
                                <activePlaceTool.icon className="h-3.5 w-3.5 shrink-0 text-brand" />
                                <span className="truncate">{activePlaceTool.hint}</span>
                                <button
                                    type="button"
                                    onClick={() => setActiveTool('hand')}
                                    className="shrink-0 rounded-lg px-2.5 py-1.5 text-[15px] font-medium text-ink-3 transition-colors hover:bg-soft hover:text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15"
                                >
                                    Cancel
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Floating: zoom and page count */}
                    <div className={cn("absolute bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-xl bg-night p-1.5", !isLoaded && "hidden")}>
                        <button type="button" onClick={() => setScale(s => Math.max(0.2, s - 0.2))} aria-label="Zoom out" title="Zoom out" className={darkButton}>
                            <ZoomOut className="h-4 w-4" />
                        </button>
                        <span className="min-w-12 text-center font-mono text-xs font-medium text-white">
                            {Math.round(scale * 100)}%
                        </span>
                        <button type="button" onClick={() => setScale(s => Math.min(4, s + 0.2))} aria-label="Zoom in" title="Zoom in" className={darkButton}>
                            <ZoomIn className="h-4 w-4" />
                        </button>
                        <span aria-hidden className="mx-0.5 h-5 w-px bg-white/15" />
                        <span className="flex items-center gap-1.5 whitespace-nowrap px-2 text-[13px] text-white/70">
                            <Files className="h-3.5 w-3.5" />
                            {numPages} {numPages === 1 ? 'page' : 'pages'}
                        </span>
                    </div>
                </div>
            </div>

            <SignatureModal
                isOpen={showSignatureModal}
                onClose={() => setShowSignatureModal(false)}
                onSave={handleSignatureSave}
                title={isInitialsField ? 'Add your initials' : 'Add your signature'}
                confirmLabel={isInitialsField ? 'Use initials' : 'Use signature'}
                guest={Boolean(guestToken)}
            />
        </div>
    );
}
