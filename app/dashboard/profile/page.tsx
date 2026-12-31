"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, Copy, FileText, Loader2, MoreHorizontal, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { cvName, type CvRecord } from "@/app/lib/cv";
import { downloadCvPdf } from "@/app/lib/cvExport";
import { errorMessage } from "@/app/lib/errors";
import { shortAgo } from "@/app/lib/jobs";
import { useCvs } from "@/app/lib/useCvs";
import { cn } from "@/app/lib/utils";
import { useAuthStore } from "@/app/store/authStore";
import { CvPaper } from "@/components/cv/CvPaper";
import { useTemplate } from "@/components/cv/DownloadMenu";
import { ConfirmDialog, Modal } from "@/components/dashboard/Modal";
import { Button, FormField, PageHead, Segmented, inputClass } from "@/components/dashboard/ui";

const heading = "font-display text-[24px] font-medium leading-[30px] tracking-[-0.025em] text-ink";
const ACCEPT = ".pdf,.doc,.docx,.txt,.md";

export default function ProfilePage() {
    const router = useRouter();
    const { masters, tailored, loading, reload } = useCvs();
    const file = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [dropping, setDropping] = useState(false);
    const [removing, setRemoving] = useState<CvRecord | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [bios, setBios] = useState(false);
    const [template] = useTemplate();

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const failed = params.get("error");
        if (params.get("success") === "google_connected") toast.success("Gmail is connected.");
        else if (failed) toast.error(`That connection didn’t work: ${failed.replace(/_/g, " ")}.`);
        if (params.has("success") || params.has("error")) window.history.replaceState({}, "", window.location.pathname);
    }, []);

    const upload = async (picked?: File | null) => {
        if (file.current) file.current.value = "";
        if (!picked) return;
        if (!/\.(pdf|docx?|txt|md)$/i.test(picked.name)) return toast.error("That needs to be a PDF, Word or text file.");
        if (picked.size > 5 * 1024 * 1024) return toast.error("That file is over 5 MB. Try a smaller version.");
        const form = new FormData();
        form.append("cv", picked);
        setUploading(true);
        const id = toast.loading("Reading your CV. This takes up to half a minute.");
        try {
            const res = await api.post("/cv/upload", form, { headers: { "Content-Type": "multipart/form-data" } });
            const list = await reload();
            const created = res.data?.profile?.id ?? list.find((c) => c.filename === picked.name)?.id;
            toast.success("Got it. Check that everything came through.", { id, action: created ? { label: "Check it", onClick: () => router.push(`/dashboard/cv/${created}`) } : undefined, duration: 8000 });
        } catch (err) {
            toast.error(errorMessage(err, "That file couldn’t be read. Try a PDF or Word version."), { id });
        } finally {
            setUploading(false);
        }
    };

    const act = async (cv: CvRecord, run: () => Promise<unknown>, done: string, fallback?: string) => {
        setBusy(cv.id);
        try {
            await run();
            await reload();
            toast.success(done);
        } catch (err) {
            toast.error(errorMessage(err, fallback));
        } finally {
            setBusy(null);
        }
    };

    const actions = (cv: CvRecord) => [
        { label: "Download PDF", run: () => downloadCvPdf(cv.document, template, cv.job ? `CV ${cv.job.company}` : "CV").catch(() => toast.error("The PDF didn’t come together. Try again.")) },
        ...(!cv.is_tailored && !cv.is_active ? [{ label: "Make this my main CV", run: () => act(cv, () => api.put(`/cv/${cv.id}/activate`), "That’s your main CV now.") }] : []),
        ...(!cv.is_tailored ? [{ label: "Read the file again", run: () => act(cv, () => api.post(`/cv/${cv.id}/reparse`), "Read again from your file. Check it over.") }] : []),
        { label: "Delete", danger: true, run: () => setRemoving(cv) },
    ];

    return (
        <div className="space-y-16">
            <input ref={file} type="file" accept={ACCEPT} className="hidden" aria-label="Upload a CV" onChange={(e) => upload(e.target.files?.[0])} />

            <div className="space-y-9">
                <PageHead
                    title="Your CVs"
                    subtitle="Everything Offerra writes starts from your main CV. Tailored copies never change it."
                    actions={
                        <Button variant="primary" icon={Upload} loading={uploading} onClick={() => file.current?.click()}>
                            {uploading ? "Reading it" : "Upload a CV"}
                        </Button>
                    }
                />

                {loading ? (
                    <div className="grid animate-pulse gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="h-[330px] rounded-[22px] bg-soft" />
                        ))}
                    </div>
                ) : (
                    <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                        {masters.map((cv) => (
                            <article key={cv.id}>
                                <Link href={`/dashboard/cv/${cv.id}`} aria-label={`Edit ${cvName(cv)}`} className="group block h-[250px] overflow-hidden rounded-[22px] bg-soft px-7 pt-7 outline-none transition-colors hover:bg-brand-50 focus-visible:ring-4 focus-visible:ring-brand/20">
                                    <div aria-hidden className="pointer-events-none transition-transform duration-300 ease-out group-hover:-translate-y-1.5">
                                        <CvPaper cv={cv.document} template={template} />
                                    </div>
                                </Link>
                                <div className="mt-3.5 flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <Link href={`/dashboard/cv/${cv.id}`} className="block truncate text-[17px] font-medium leading-6 text-ink hover:text-brand">
                                            {cvName(cv)}
                                        </Link>
                                        <p className="truncate text-[15px] text-ink-3">
                                            {cv.is_active && <span className="font-medium text-brand">Main CV, </span>}
                                            updated {shortAgo(cv.updated_at) === "Today" ? "today" : `${shortAgo(cv.updated_at)} ago`}
                                        </p>
                                    </div>
                                    <Menu label={`Options for ${cvName(cv)}`} busy={busy === cv.id} items={actions(cv)} />
                                </div>
                            </article>
                        ))}
                        <button
                            onClick={() => file.current?.click()}
                            disabled={uploading}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setDropping(true);
                            }}
                            onDragLeave={() => setDropping(false)}
                            onDrop={(e) => {
                                e.preventDefault();
                                setDropping(false);
                                upload(e.dataTransfer.files?.[0]);
                            }}
                            className={cn(
                                "flex h-[250px] flex-col items-center justify-center gap-3 rounded-[22px] border-2 border-dashed px-8 text-center outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
                                dropping ? "border-brand bg-brand-50" : "border-line-strong hover:border-brand-300 hover:bg-soft"
                            )}
                        >
                            {uploading ? <Loader2 className="h-6 w-6 animate-spin text-brand" /> : <Plus className="h-6 w-6 text-brand" />}
                            <span className="text-base font-medium text-ink">{uploading ? "Reading your CV" : masters.length ? "Add another CV" : "Drop your CV here"}</span>
                            <span className="text-[15px] leading-[22px] text-ink-3">PDF, Word or text, up to 5 MB</span>
                        </button>
                    </div>
                )}
            </div>

            {tailored.length > 0 && (
                <section>
                    <h2 className={heading}>Tailored to a job</h2>
                    <ul className="mt-5 divide-y divide-line border-y border-line">
                        {tailored.map((cv) => (
                            <li key={cv.id} className="flex items-center gap-4 py-3.5">
                                <Link href={`/dashboard/cv/${cv.id}`} className="group flex min-w-0 flex-1 items-center gap-4 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-brand/15">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand">
                                        <FileText className="h-5 w-5" />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block truncate text-base font-medium leading-6 text-ink group-hover:text-brand">{cvName(cv)}</span>
                                        <span className="block truncate text-[15px] text-ink-3">{shortAgo(cv.updated_at) === "Today" ? "Saved today" : `Saved ${shortAgo(cv.updated_at)} ago`}</span>
                                    </span>
                                </Link>
                                <Menu label={`Options for ${cvName(cv)}`} busy={busy === cv.id} items={actions(cv)} />
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <PublicPage hasCv={masters.length + tailored.length > 0} />

            <section className="flex flex-col gap-5 border-t border-line pt-10 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className={heading}>Bios for your other profiles</h2>
                    <p className="mt-1.5 max-w-[560px] text-base leading-[25px] text-ink-3">LinkedIn, GitHub, X and Upwork, each written to fit, from your main CV.</p>
                </div>
                <Button disabled={!masters.length} onClick={() => setBios(true)}>
                    Write my bios
                </Button>
            </section>

            <Bios open={bios} onClose={() => setBios(false)} />
            <ConfirmDialog
                open={removing !== null}
                onClose={() => setRemoving(null)}
                busy={busy !== null}
                title="Delete this CV?"
                body={removing ? `${cvName(removing)} will be gone for good. ${removing.is_tailored ? "Your main CV stays as it is." : "Copies you’ve already tailored from it stay."}` : ""}
                onConfirm={async () => {
                    if (!removing) return;
                    await act(removing, () => api.delete(`/cv/${removing.id}`), "Deleted.", "Couldn’t delete that CV.");
                    setRemoving(null);
                }}
            />
        </div>
    );
}

function Menu({ label, items, busy }: { label: string; items: { label: string; run: () => void; danger?: boolean }[]; busy: boolean }) {
    const [open, setOpen] = useState(false);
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
    return (
        <div ref={ref} className="relative shrink-0">
            <button aria-label={label} aria-expanded={open} disabled={busy} onClick={() => setOpen((o) => !o)} className={cn("flex h-10 w-10 items-center justify-center rounded-xl text-ink-3 outline-none hover:bg-soft hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/20", open && "bg-soft text-ink")}>
                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <MoreHorizontal className="h-5 w-5" />}
            </button>
            {open && (
                <div className="absolute right-0 top-11 z-20 w-56 rounded-2xl border border-line-strong bg-white p-1.5">
                    {items.map((item) => (
                        <button
                            key={item.label}
                            onClick={() => {
                                setOpen(false);
                                item.run();
                            }}
                            className={cn("block w-full rounded-lg px-3 py-2 text-left text-[15px]", item.danger ? "text-danger hover:bg-danger-bg" : "text-ink-2 hover:bg-soft hover:text-ink")}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

const EMPTY_PAGE = { username: "", public_profile_enabled: false, location: "", linkedin_url: "", github_url: "", twitter_url: "", portfolio_url: "", professional_headline: "", profile_theme: "modern" };
type Page = typeof EMPTY_PAGE;

const LINKS = [
    ["linkedin_url", "LinkedIn", "https://linkedin.com/in/you"],
    ["github_url", "GitHub", "https://github.com/you"],
    ["twitter_url", "X", "https://x.com/you"],
    ["portfolio_url", "Portfolio", "https://you.com"],
] as const;

/** The page at offerra.click/u/<name> that people can send to recruiters. */
function PublicPage({ hasCv }: { hasCv: boolean }) {
    const { user, setUser } = useAuthStore();
    const [page, setPage] = useState<Page>(EMPTY_PAGE);
    const [free, setFree] = useState<boolean | null>(null);
    const [busy, setBusy] = useState<"save" | "fill" | null>(null);
    const [copied, setCopied] = useState(false);
    const edited = useRef(false);

    const load = useCallback((u: typeof user) => {
        if (!u || edited.current) return;
        const source = u as unknown as Record<string, unknown>;
        setPage(Object.fromEntries(Object.entries(EMPTY_PAGE).map(([key, empty]) => [key, source[key] ?? empty])) as Page);
    }, []);

    useEffect(() => load(user), [user, load]);

    const set = <K extends keyof Page>(key: K, value: Page[K]) => {
        edited.current = true;
        setPage((p) => ({ ...p, [key]: value }));
    };

    useEffect(() => {
        setFree(null);
        if (page.username.length < 3 || page.username === user?.username) return;
        const timer = setTimeout(() => {
            api.get("/profile/check-username", { params: { username: page.username } })
                .then((res) => setFree(Boolean(res.data.available)))
                .catch(() => {});
        }, 400);
        return () => clearTimeout(timer);
    }, [page.username, user?.username]);

    const save = async (change: Partial<Page> = {}) => {
        const next = { ...page, ...change };
        setPage(next);
        setBusy("save");
        try {
            const res = await api.put("/profile/settings", next);
            edited.current = false;
            const saved = res.data?.user ?? res.data;
            if (saved?.email) setUser(saved);
            toast.success(next.public_profile_enabled ? "Your page is live." : "Saved.");
        } catch (err) {
            edited.current = true;
            setPage((p) => ({ ...p, public_profile_enabled: page.public_profile_enabled }));
            toast.error(errorMessage(err, "That didn’t save. Check the links are full addresses."));
        } finally {
            setBusy(null);
        }
    };

    const fill = async () => {
        setBusy("fill");
        try {
            const { data } = await api.post("/profile/deduce");
            const found = data?.deduced ?? {};
            edited.current = true;
            setPage((p) => ({ ...p, ...Object.fromEntries(Object.entries(found).filter(([k, v]) => k in EMPTY_PAGE && v)) }));
            toast.success("Filled in from your CV. Check it, then save.");
        } catch (err) {
            toast.error(errorMessage(err));
        } finally {
            setBusy(null);
        }
    };

    const live = Boolean(user?.public_profile_enabled && user?.username);
    const url = `offerra.click/u/${user?.username}`;
    const nameHint = free === false ? "Somebody has that one." : free ? "That one’s free." : page.username.length > 0 && page.username.length < 3 ? "At least three letters." : undefined;

    return (
        <section id="public-profile" className="scroll-mt-8 border-t border-line pt-10">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h2 className={heading}>Your public page</h2>
                    <p className="mt-1.5 max-w-[560px] text-base leading-[25px] text-ink-3">One clean link with your work and skills, ready to send to a recruiter.</p>
                </div>
                {hasCv && (
                    <Button loading={busy === "fill"} disabled={busy !== null} onClick={fill}>
                        Fill in from my CV
                    </Button>
                )}
            </div>

            {live && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[18px] bg-ok-bg px-5 py-4">
                    <a href={`/u/${user?.username}`} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-2 text-base font-medium text-ink hover:text-brand">
                        <span className="truncate">{url}</span>
                        <ArrowUpRight className="h-[18px] w-[18px] shrink-0" />
                    </a>
                    <div className="flex gap-2.5">
                        <Button
                            size="sm"
                            icon={copied ? Check : Copy}
                            onClick={() => {
                                navigator.clipboard.writeText(`https://${url}`);
                                setCopied(true);
                                setTimeout(() => setCopied(false), 1600);
                            }}
                        >
                            {copied ? "Copied" : "Copy link"}
                        </Button>
                        <Button size="sm" disabled={busy !== null} onClick={() => save({ public_profile_enabled: false })}>
                            Take it down
                        </Button>
                    </div>
                </div>
            )}

            <form
                className="mt-7 space-y-5"
                onSubmit={(e) => {
                    e.preventDefault();
                    save({ public_profile_enabled: true });
                }}
            >
                <div className="grid gap-5 sm:grid-cols-2 min-[106rem]:grid-cols-4">
                    <FormField label="Your link" hint={nameHint} className="min-[106rem]:col-span-2">
                        <span className={cn(inputClass, "flex items-center focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10", free === false && "border-danger")}>
                            <span className="shrink-0 text-ink-4">offerra.click/u/</span>
                            <input required minLength={3} maxLength={30} value={page.username} onChange={(e) => set("username", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} autoComplete="off" spellCheck={false} placeholder="yourname" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-4" />
                        </span>
                    </FormField>
                    <FormField label="Headline">
                        <input value={page.professional_headline} maxLength={255} onChange={(e) => set("professional_headline", e.target.value)} placeholder="Backend engineer, payments" className={inputClass} />
                    </FormField>
                    <FormField label="Location">
                        <input value={page.location} maxLength={100} onChange={(e) => set("location", e.target.value)} placeholder="Lagos, Nigeria" className={inputClass} />
                    </FormField>
                    {LINKS.map(([key, label, placeholder]) => (
                        <FormField key={key} label={label}>
                            <input type="url" value={page[key]} onChange={(e) => set(key, e.target.value)} placeholder={placeholder} className={inputClass} />
                        </FormField>
                    ))}
                </div>
                <div className="flex flex-col gap-5 pt-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                        <span className="text-[15px] font-medium text-ink">Style</span>
                        <Segmented
                            value={page.profile_theme}
                            onChange={(v) => set("profile_theme", v)}
                            options={[
                                { value: "modern", label: "Modern" },
                                { value: "minimalist", label: "Minimal" },
                                { value: "bento", label: "Bento" },
                            ]}
                        />
                    </div>
                    <Button type="submit" variant="primary" loading={busy === "save"} disabled={busy !== null || free === false}>
                        {live ? "Save changes" : "Publish my page"}
                    </Button>
                </div>
            </form>
        </section>
    );
}

const PLATFORMS = [
    ["linkedin", "LinkedIn"],
    ["github", "GitHub"],
    ["twitter", "X"],
    ["upwork", "Upwork"],
] as const;

function Bios({ open, onClose }: { open: boolean; onClose: () => void }) {
    const [data, setData] = useState<Record<string, unknown> | null>(null);
    const [failed, setFailed] = useState<string | null>(null);
    const [tab, setTab] = useState<string>("linkedin");
    const [asked, setAsked] = useState(0);
    const running = useRef(false);

    useEffect(() => {
        if (!open || data || running.current) return;
        running.current = true;
        setFailed(null);
        api.post("/cv/generate-bios")
            .then((res) => setData(res.data))
            .catch((err) => setFailed(errorMessage(err)))
            .finally(() => (running.current = false));
    }, [open, data, asked]);

    const value = data?.[tab];
    const parts: [string, string][] = !value ? [] : typeof value === "string" ? [["", value]] : Object.entries(value as object).map(([k, v]) => [k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), String(v ?? "")]);

    return (
        <Modal open={open} onClose={onClose} width={680} title="Your bios" subtitle="Copy what you need. Change anything that doesn’t sound like you.">
            {failed ? (
                <div className="space-y-4 py-4">
                    <p className="text-base text-ink-2">{failed}</p>
                    <Button onClick={() => setAsked((n) => n + 1)}>Try again</Button>
                </div>
            ) : !data ? (
                <div role="status" className="flex items-center gap-3 py-12 text-base text-ink-3">
                    <Loader2 className="h-5 w-5 animate-spin text-brand" />
                    Writing them from your main CV. About 20 seconds.
                </div>
            ) : (
                <div className="space-y-6">
                    <Segmented value={tab} onChange={setTab} options={PLATFORMS.filter(([key]) => data[key]).map(([value, label]) => ({ value: value as string, label }))} />
                    {parts.map(([label, text]) => (
                        <div key={label}>
                            <div className="flex items-center justify-between gap-4">
                                <p className="text-[15px] font-medium text-ink">{label || "Bio"}</p>
                                <button
                                    onClick={() => {
                                        navigator.clipboard.writeText(text);
                                        toast.success("Copied.");
                                    }}
                                    className="inline-flex items-center gap-1.5 text-[15px] font-medium text-brand hover:text-brand-deep"
                                >
                                    <Copy className="h-4 w-4" />
                                    Copy
                                </button>
                            </div>
                            <p className="mt-2 whitespace-pre-line rounded-2xl bg-soft px-5 py-4 text-base leading-[26px] text-ink-2">{text}</p>
                        </div>
                    ))}
                </div>
            )}
        </Modal>
    );
}
