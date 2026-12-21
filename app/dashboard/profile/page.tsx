"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Upload, FileText, Sparkles, Plus, MoreVertical, Eye, Star, Wand2, Trash2,
    Briefcase, Link2, MapPin, Linkedin, Github, Twitter, Globe, Copy, Check,
    X, ExternalLink, Puzzle, RefreshCw, Loader2, Zap,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { useAuthStore } from "@/app/store/authStore";
import { cn } from "@/app/lib/utils";
import { CHROME_STORE_URL, EXTENSION_FLAG_KEY } from "@/app/lib/constants";
import { useBillingEnabled } from "@/app/lib/useBillingEnabled";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import CVPreviewModal from "@/components/ui/CVPreviewModal";
import { Button, Card, CardHead, Chip, EmptyState, PageHead, Segmented, initials } from "@/components/dashboard/ui";

/** Gmail sync is paused while inbox scanning is being made reliable. Flip this to bring the card back. */
const GMAIL_SYNC_READY = false;

interface CVData {
    id: string;
    filename: string;
    profile_name: string;
    is_active: boolean;
    parsed_data: any;
    parsed_at: string;
    created_at: string;
}

type Platform = "linkedin" | "github" | "twitter" | "upwork";

const PLATFORMS: { key: Platform; label: string; icon: ComponentType<{ className?: string }> }[] = [
    { key: "linkedin", label: "LinkedIn", icon: Linkedin },
    { key: "github", label: "GitHub", icon: Github },
    { key: "twitter", label: "X", icon: Twitter },
    { key: "upwork", label: "Upwork", icon: Briefcase },
];

const THEMES = [
    { value: "modern", label: "Modern" },
    { value: "minimalist", label: "Minimal" },
    { value: "bento", label: "Bento" },
] as const;

const SOCIAL_FIELDS = [
    { key: "linkedin_url", label: "LinkedIn", icon: Linkedin, placeholder: "https://linkedin.com/in/…" },
    { key: "github_url", label: "GitHub", icon: Github, placeholder: "https://github.com/…" },
    { key: "twitter_url", label: "X", icon: Twitter, placeholder: "https://x.com/…" },
    { key: "portfolio_url", label: "Portfolio", icon: Link2, placeholder: "https://yourportfolio.com" },
] as const;

const GoogleIcon = () => (
    <svg className="shrink-0" width="16" height="16" viewBox="0 0 24 24" aria-hidden>
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
        <path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" fill="#FBBC05" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
    </svg>
);

function formatDay(value?: string | null) {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    const sameYear = d.getFullYear() === new Date().getFullYear();
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
}

function humanise(key: string) {
    return key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

function copy(text: string, label = "Copied") {
    navigator.clipboard.writeText(text);
    toast.success(label);
}

/* ---------- small pieces ---------- */

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            onClick={() => onChange(!checked)}
            className={cn(
                "relative h-6 w-10 shrink-0 rounded-full outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
                checked ? "bg-brand" : "bg-line-strong"
            )}
        >
            <span
                className={cn(
                    "absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-[left]",
                    checked ? "left-[19px]" : "left-[3px]"
                )}
            />
        </button>
    );
}

function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: ReactNode; children: ReactNode }) {
    return (
        <div className="min-w-0 space-y-1.5">
            <label htmlFor={htmlFor} className="block text-[13px] font-medium leading-[18px] text-ink-2">
                {label}
            </label>
            {children}
            {hint}
        </div>
    );
}

/** An input with a leading icon, styled like the Figma inputs. */
function IconInput({
    id,
    icon: Icon,
    prefix,
    trailing,
    className,
    ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & {
    icon: ComponentType<{ className?: string }>;
    prefix?: string;
    trailing?: ReactNode;
}) {
    return (
        <div
            className={cn(
                "flex h-[42px] items-center gap-2 rounded-[10px] border border-line-strong bg-white px-3 transition-colors focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10",
                className
            )}
        >
            <Icon className="h-[15px] w-[15px] shrink-0 text-ink-4" />
            <div className="flex min-w-0 flex-1 items-center">
                {prefix && <span className="shrink-0 select-none text-sm text-ink-4">{prefix}</span>}
                <input
                    id={id}
                    className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-4"
                    {...rest}
                />
            </div>
            {trailing}
        </div>
    );
}

type MenuItem = {
    label: string;
    icon: ComponentType<{ className?: string }>;
    onClick?: () => void;
    href?: string;
    danger?: boolean;
    hidden?: boolean;
};

function RowMenu({ label, items }: { label: string; items: MenuItem[] }) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const itemClass = (danger?: boolean) =>
        cn(
            "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors",
            danger ? "text-danger hover:bg-danger-bg" : "text-ink-2 hover:bg-soft hover:text-ink"
        );

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                aria-label={label}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg text-ink-4 transition-colors hover:bg-soft hover:text-ink",
                    open && "bg-soft text-ink"
                )}
            >
                <MoreVertical className="h-4 w-4" />
            </button>
            {open && (
                <div
                    role="menu"
                    className="absolute right-0 top-9 z-20 w-52 rounded-xl border border-line bg-white p-1 shadow-[0_16px_40px_-16px_rgba(29,29,39,0.25)]"
                >
                    {items
                        .filter((i) => !i.hidden)
                        .map(({ label: text, icon: Icon, onClick, href, danger }) =>
                            href ? (
                                <Link key={text} role="menuitem" href={href} className={itemClass(danger)}>
                                    <Icon className="h-4 w-4 shrink-0" />
                                    {text}
                                </Link>
                            ) : (
                                <button
                                    key={text}
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        setOpen(false);
                                        onClick?.();
                                    }}
                                    className={itemClass(danger)}
                                >
                                    <Icon className="h-4 w-4 shrink-0" />
                                    {text}
                                </button>
                            )
                        )}
                </div>
            )}
        </div>
    );
}

/* ---------- page ---------- */

export default function ProfilePage() {
    const { user, setUser } = useAuthStore();
    const [cvs, setCvs] = useState<CVData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const [isDeleting, setIsDeleting] = useState<string | null>(null);
    const [previewCv, setPreviewCv] = useState<CVData | null>(null);
    const [isGeneratingBios, setIsGeneratingBios] = useState(false);
    const [biosData, setBiosData] = useState<any>(null);
    const [biosPlatform, setBiosPlatform] = useState<Platform | null>(null);
    const [isConnectingGmail, setIsConnectingGmail] = useState(false);
    const [confirmDisconnect, setConfirmDisconnect] = useState(false);
    const [cvToDelete, setCvToDelete] = useState<CVData | null>(null);
    const [extensionAdded, setExtensionAdded] = useState(false);
    const billingEnabled = useBillingEnabled();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [profileSettings, setProfileSettings] = useState({
        username: "",
        public_profile_enabled: false,
        location: "",
        linkedin_url: "",
        github_url: "",
        twitter_url: "",
        portfolio_url: "",
        professional_headline: "",
        profile_theme: "modern",
    });
    const [isDeducing, setIsDeducing] = useState(false);
    const [usernameAvailable, setUsernameAvailable] = useState<null | boolean>(null);
    const [isCheckingUsername, setIsCheckingUsername] = useState(false);
    const [isSavingProfile, setIsSavingProfile] = useState(false);
    const usernameDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Set once the person edits the form, so a late refresh of their account doesn't overwrite their typing.
    const formDirtyRef = useRef(false);

    const fillForm = (u: typeof user) => {
        if (!u || formDirtyRef.current) return;
        setProfileSettings({
            username: u.username ?? "",
            public_profile_enabled: u.public_profile_enabled ?? false,
            location: u.location ?? "",
            linkedin_url: u.linkedin_url ?? "",
            github_url: u.github_url ?? "",
            twitter_url: u.twitter_url ?? "",
            portfolio_url: u.portfolio_url ?? "",
            professional_headline: u.professional_headline ?? "",
            profile_theme: u.profile_theme ?? "modern",
        });
    };

    useEffect(() => {
        fillForm(user);
        // Only when a different user signs in; the fresh copy from /user is applied after it loads below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    const fetchCVs = async () => {
        setIsLoading(true);
        try {
            const res = await api.get("/cv");
            setCvs(res.data.cvs || []);
        } catch {
            toast.error("Failed to load your resumes.");
            setCvs([]);
        } finally {
            setIsLoading(false);
        }
    };

    const refreshUser = async () => {
        try {
            const res = await api.get("/user");
            if (res.data) {
                setUser(res.data);
                fillForm(res.data);
            }
        } catch (err) {
            console.error("Failed to refresh user data", err);
        }
    };

    useEffect(() => {
        fetchCVs();
        setExtensionAdded(localStorage.getItem(EXTENSION_FLAG_KEY) === "1");

        const urlParams = new URLSearchParams(window.location.search);
        const success = urlParams.get("success");
        const error = urlParams.get("error");

        if (success || error) {
            window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
        }

        (async () => {
            await refreshUser();
            if (success === "google_connected") {
                toast.success("Gmail connected successfully!");
            } else if (error) {
                toast.error(`Connection failed: ${error.replace(/_/g, " ")}`);
            }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /* ---------- resumes ---------- */

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (fileInputRef.current) fileInputRef.current.value = "";
        const allowedTypes = [
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "text/plain",
        ];
        if (!allowedTypes.includes(file.type) && !file.name.endsWith(".md")) {
            toast.error("Please upload a PDF, Word, or TXT file.");
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error("File size must be less than 5MB.");
            return;
        }
        const formData = new FormData();
        formData.append("cv", file);
        setIsUploading(true);
        const loadingId = toast.loading("Analyzing your resume...");
        try {
            await api.post("/cv/upload", formData, { headers: { "Content-Type": "multipart/form-data" } });
            toast.success("Resume uploaded successfully!", { id: loadingId });
            fetchCVs();
        } catch {
            toast.error("Failed to upload. Please try again.", { id: loadingId });
        } finally {
            setIsUploading(false);
        }
    };

    const confirmDelete = async () => {
        if (!cvToDelete) return;
        const id = cvToDelete.id;
        setIsDeleting(id);
        setCvToDelete(null);
        try {
            await api.delete(`/cv/${id}`);
            toast.success("Resume deleted!");
            fetchCVs();
        } catch {
            toast.error("Failed to delete resume.");
        } finally {
            setIsDeleting(null);
        }
    };

    const handleActivateCV = async (id: string) => {
        const loadingId = toast.loading("Updating your default resume...");
        try {
            await api.put(`/cv/${id}/activate`);
            toast.success("Default resume updated!", { id: loadingId });
            fetchCVs();
        } catch {
            toast.error("Failed to update your default resume.", { id: loadingId });
        }
    };

    /* ---------- bios ---------- */

    const handleGenerateBios = async (open: Platform = biosPlatform ?? "linkedin") => {
        setIsGeneratingBios(true);
        const loadingId = toast.loading("Writing bios from your resume...");
        try {
            const res = await api.post("/cv/generate-bios");
            setBiosData(res.data);
            setBiosPlatform(open);
            toast.success("Bios ready!", { id: loadingId });
        } catch {
            toast.error("Failed to generate bios. Make sure you have an active resume.", { id: loadingId });
        } finally {
            setIsGeneratingBios(false);
        }
    };

    const openBios = (platform: Platform = "linkedin") => {
        if (biosData) setBiosPlatform(platform);
        else handleGenerateBios(platform);
    };

    /* ---------- gmail (paused) ---------- */

    const handleConnectGmail = async () => {
        setIsConnectingGmail(true);
        try {
            const res = await api.get("/auth/google/redirect");
            const url = res.data?.url;
            if (url) window.location.href = url;
        } catch {
            toast.error("Failed to initiate Google connection.");
            setIsConnectingGmail(false);
        }
    };

    const handleSyncGmail = async () => {
        setIsConnectingGmail(true);
        try {
            await api.post("/auth/google/sync");
            toast.success("Sync started in the background!");
        } catch {
            toast.error("Sync failed to start.");
        } finally {
            setIsConnectingGmail(false);
        }
    };

    const handleDisconnectGmail = async () => {
        setIsConnectingGmail(true);
        try {
            const res = await api.post("/auth/google/disconnect");
            const u = res.data?.user ?? res.data;
            if (u) setUser(u);
            toast.success("Google account disconnected and access revoked.");
        } catch {
            toast.error("Failed to disconnect Gmail.");
        } finally {
            setIsConnectingGmail(false);
            setConfirmDisconnect(false);
        }
    };

    /* ---------- public profile ---------- */

    const handleUsernameChange = (value: string) => {
        const sanitized = value.toLowerCase().replace(/[^a-z0-9-]/g, "");
        formDirtyRef.current = true;
        setProfileSettings((prev) => ({ ...prev, username: sanitized }));
        setUsernameAvailable(null);
        if (usernameDebounceRef.current) clearTimeout(usernameDebounceRef.current);
        if (sanitized.length < 3 || sanitized === user?.username) return;
        usernameDebounceRef.current = setTimeout(async () => {
            setIsCheckingUsername(true);
            try {
                const res = await api.get("/profile/check-username", { params: { username: sanitized } });
                setUsernameAvailable(res.data.available);
            } catch {
                setUsernameAvailable(null);
            } finally {
                setIsCheckingUsername(false);
            }
        }, 500);
    };

    const saveProfileSettings = async () => {
        setIsSavingProfile(true);
        try {
            const res = await api.put("/profile/settings", profileSettings);
            const u = res.data?.user ?? res.data;
            if (u) setUser(u);
            formDirtyRef.current = false;
            toast.success("Public profile saved!");
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to save profile.");
        } finally {
            setIsSavingProfile(false);
        }
    };

    const handleDeduceFromCV = async () => {
        setIsDeducing(true);
        const loadingId = toast.loading("Reading your resume to fill in your profile...");
        try {
            const res = await api.post("/profile/deduce");
            const deduced = res.data?.deduced ?? {};
            formDirtyRef.current = true;
            setProfileSettings((prev) => ({
                ...prev,
                location: deduced?.location || prev.location,
                linkedin_url: deduced?.linkedin_url || prev.linkedin_url,
                github_url: deduced?.github_url || prev.github_url,
                twitter_url: deduced?.twitter_url || prev.twitter_url,
                portfolio_url: deduced?.portfolio_url || prev.portfolio_url,
                professional_headline: deduced?.professional_headline || prev.professional_headline,
            }));
            toast.success("Filled from your resume. Don't forget to save.", { id: loadingId });
        } catch (err: any) {
            toast.error(err.response?.data?.error || "Failed to read your resume.", { id: loadingId });
        } finally {
            setIsDeducing(false);
        }
    };

    const setField = (key: keyof typeof profileSettings, value: string | boolean) => {
        formDirtyRef.current = true;
        setProfileSettings((prev) => ({ ...prev, [key]: value }));
    };

    /* ---------- derived ---------- */

    const activeCv = cvs.find((cv) => cv.is_active) || cvs[0] || null;
    const headline =
        user?.professional_headline || activeCv?.parsed_data?.current_title || activeCv?.parsed_data?.headline || "";
    const identityLine = [headline, user?.location].filter(Boolean).join(" · ") || user?.email || "";
    const publicUrl = profileSettings.username ? `offerra.click/u/${profileSettings.username}` : "";
    const isLive = Boolean(user?.public_profile_enabled && user?.username);

    const gmailConnected = !!user?.google_account;
    const gmailExpired = user?.google_account?.status === "disconnected";

    const markExtension = () => {
        localStorage.setItem(EXTENSION_FLAG_KEY, "1");
        setExtensionAdded(true);
    };

    return (
        <div className="space-y-6 pb-16">
            <input
                type="file"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,.doc,.docx,.txt"
            />

            <PageHead
                title="Profile"
                subtitle="Manage your resumes, connections and public profile."
                actions={
                    <>
                        <Button
                            icon={Sparkles}
                            onClick={() => openBios()}
                            loading={isGeneratingBios}
                            disabled={cvs.length === 0}
                        >
                            {biosData ? "View bios" : "Generate bios"}
                        </Button>
                        <Button
                            variant="primary"
                            icon={Upload}
                            onClick={() => fileInputRef.current?.click()}
                            loading={isUploading}
                        >
                            Upload resume
                        </Button>
                    </>
                }
            />

            {/* Identity */}
            <Card className="flex flex-wrap items-center gap-4 p-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand text-lg font-medium text-white">
                    {initials(user?.name)}
                </span>
                <div className="min-w-0 flex-1">
                    <div className="truncate text-lg font-medium leading-6 tracking-[-0.01em] text-ink">
                        {user?.name || "Your name"}
                    </div>
                    <div className="mt-0.5 truncate text-sm leading-5 text-ink-3">{identityLine}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Chip tone="blue" size="md">
                        {user?.plan?.name || "Starter pack"}
                    </Chip>
                    {billingEnabled === false && (
                        <Chip tone="green" size="md" dot>
                            Free mode active
                        </Chip>
                    )}
                    {billingEnabled && (
                        <Chip tone="gray" size="md">
                            {(user?.credits ?? 0).toLocaleString()} credits
                        </Chip>
                    )}
                </div>
            </Card>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
                {/* Left */}
                <div className="min-w-0 space-y-6">
                    {/* Resumes */}
                    <Card>
                        <CardHead
                            className="border-b border-line px-5 pb-3.5 pt-[18px]"
                            title="My resumes"
                            subtitle={
                                isLoading
                                    ? "Loading…"
                                    : `${cvs.length} ${cvs.length === 1 ? "file" : "files"} · used across every AI tool`
                            }
                            action={
                                <Button
                                    size="sm"
                                    icon={Plus}
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                >
                                    Add
                                </Button>
                            }
                        />

                        {isLoading ? (
                            <div className="divide-y divide-line">
                                {[0, 1, 2].map((i) => (
                                    <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                                        <div className="h-9 w-9 animate-pulse rounded-[9px] bg-soft" />
                                        <div className="flex-1 space-y-2">
                                            <div className="h-3.5 w-48 animate-pulse rounded bg-soft" />
                                            <div className="h-3 w-28 animate-pulse rounded bg-soft" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : cvs.length === 0 ? (
                            <EmptyState
                                icon={FileText}
                                title="No resumes yet"
                                body="Upload a resume to unlock CV matching, tailored rewrites, cover letters and bios."
                                action={
                                    <Button variant="primary" icon={Upload} onClick={() => fileInputRef.current?.click()} loading={isUploading}>
                                        Upload resume
                                    </Button>
                                }
                            />
                        ) : (
                            <ul className="divide-y divide-line">
                                {cvs.map((cv) => {
                                    const updated = formatDay(cv.parsed_at || cv.created_at);
                                    const meta = [updated && `Updated ${updated}`, cv.profile_name].filter(Boolean).join(" · ");
                                    return (
                                        <li key={cv.id} className="flex items-center gap-3 px-5 py-3.5">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-soft text-danger">
                                                <FileText className="h-[18px] w-[18px]" />
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setPreviewCv(cv)}
                                                className="min-w-0 flex-1 text-left"
                                                title="View what Offerra read from this resume"
                                            >
                                                <span className="block truncate text-sm font-medium leading-5 text-ink hover:text-brand">
                                                    {cv.filename || cv.profile_name || "Untitled resume"}
                                                </span>
                                                {meta && <span className="mt-px block truncate text-[13px] leading-[18px] text-ink-3">{meta}</span>}
                                            </button>
                                            {cv.is_active && <Chip tone="blue">Default</Chip>}
                                            {isDeleting === cv.id ? (
                                                <span className="flex h-8 w-8 items-center justify-center text-ink-4">
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                </span>
                                            ) : (
                                                <RowMenu
                                                    label={`Actions for ${cv.filename}`}
                                                    items={[
                                                        { label: "View details", icon: Eye, onClick: () => setPreviewCv(cv) },
                                                        { label: "Set as default", icon: Star, onClick: () => handleActivateCV(cv.id), hidden: cv.is_active },
                                                        { label: "Tailor to a job", icon: Wand2, href: `/dashboard/optimizer?edit=${cv.id}` },
                                                        { label: "Delete", icon: Trash2, onClick: () => setCvToDelete(cv), danger: true },
                                                    ]}
                                                />
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </Card>

                    {/* Public profile */}
                    <Card id="public-profile" className="scroll-mt-6 space-y-4 p-5">
                        <CardHead
                            title={
                                <span className="inline-flex items-center gap-2">
                                    Public profile
                                    {isLive && (
                                        <Chip tone="green" dot>
                                            Live
                                        </Chip>
                                    )}
                                </span>
                            }
                            subtitle="Share a clean page with recruiters"
                            action={
                                <Switch
                                    label="Public profile"
                                    checked={profileSettings.public_profile_enabled}
                                    onChange={(v) => setField("public_profile_enabled", v)}
                                />
                            }
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <Field label="Headline" htmlFor="pp-headline">
                                <IconInput
                                    id="pp-headline"
                                    icon={Briefcase}
                                    value={profileSettings.professional_headline}
                                    onChange={(e) => setField("professional_headline", e.target.value)}
                                    placeholder="Backend Engineer"
                                    maxLength={255}
                                />
                            </Field>
                            <Field
                                label="Username"
                                htmlFor="pp-username"
                                hint={
                                    usernameAvailable === false ? (
                                        <p className="text-xs text-danger">That username is taken.</p>
                                    ) : usernameAvailable === true ? (
                                        <p className="text-xs text-ok">Available.</p>
                                    ) : profileSettings.username && profileSettings.username.length < 3 ? (
                                        <p className="text-xs text-ink-4">At least 3 characters.</p>
                                    ) : null
                                }
                            >
                                <IconInput
                                    id="pp-username"
                                    icon={Link2}
                                    prefix="offerra.click/u/"
                                    value={profileSettings.username}
                                    onChange={(e) => handleUsernameChange(e.target.value)}
                                    placeholder="yourname"
                                    maxLength={30}
                                    autoComplete="off"
                                    spellCheck={false}
                                    trailing={
                                        isCheckingUsername ? (
                                            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-ink-4" />
                                        ) : usernameAvailable === true ? (
                                            <Check className="h-3.5 w-3.5 shrink-0 text-ok" />
                                        ) : usernameAvailable === false ? (
                                            <X className="h-3.5 w-3.5 shrink-0 text-danger" />
                                        ) : null
                                    }
                                />
                            </Field>
                            <Field label="Location" htmlFor="pp-location">
                                <IconInput
                                    id="pp-location"
                                    icon={MapPin}
                                    value={profileSettings.location}
                                    onChange={(e) => setField("location", e.target.value)}
                                    placeholder="Lagos, Nigeria"
                                    maxLength={100}
                                />
                            </Field>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {SOCIAL_FIELDS.map(({ key, label, icon, placeholder }) => (
                                <Field key={key} label={label} htmlFor={`pp-${key}`}>
                                    <IconInput
                                        id={`pp-${key}`}
                                        type="url"
                                        icon={icon}
                                        value={profileSettings[key]}
                                        onChange={(e) => setField(key, e.target.value)}
                                        placeholder={placeholder}
                                    />
                                </Field>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <span className="text-[13px] font-medium text-ink-2">Page style</span>
                                <Segmented
                                    options={THEMES.map((t) => ({ value: t.value, label: t.label }))}
                                    value={profileSettings.profile_theme as (typeof THEMES)[number]["value"]}
                                    onChange={(v) => setField("profile_theme", v)}
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                {isLive && publicUrl ? (
                                    <div className="flex items-center gap-1.5">
                                        <Globe className="h-4 w-4 shrink-0 text-brand" />
                                        <a
                                            href={`/u/${user?.username}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="truncate text-[13px] font-medium text-brand hover:underline"
                                        >
                                            offerra.click/u/{user?.username}
                                        </a>
                                        <button
                                            type="button"
                                            aria-label="Copy profile link"
                                            onClick={() => copy(`https://offerra.click/u/${user?.username}`, "Link copied")}
                                            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-4 hover:bg-soft hover:text-ink"
                                        >
                                            <Copy className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                ) : (
                                    <p className="text-[13px] text-ink-3">
                                        {profileSettings.public_profile_enabled
                                            ? "Pick a username and save to publish your page."
                                            : "Your page is hidden. Turn it on and save to share it."}
                                    </p>
                                )}
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    icon={Sparkles}
                                    onClick={handleDeduceFromCV}
                                    loading={isDeducing}
                                    disabled={cvs.length === 0}
                                    title="Fill these fields from your default resume"
                                >
                                    Fill from CV
                                </Button>
                                <Button
                                    size="sm"
                                    variant="primary"
                                    onClick={saveProfileSettings}
                                    loading={isSavingProfile}
                                    disabled={usernameAvailable === false}
                                >
                                    Save changes
                                </Button>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Right */}
                <div className="min-w-0 space-y-6">
                    {/* Gmail sync */}
                    <Card className="space-y-3.5 p-5">
                        <CardHead
                            title="Gmail sync"
                            subtitle="Spots interview invites and replies"
                            action={
                                !GMAIL_SYNC_READY ? (
                                    <Chip tone="amber">Coming soon</Chip>
                                ) : gmailConnected && !gmailExpired ? (
                                    <Chip tone="green" dot>
                                        Connected
                                    </Chip>
                                ) : gmailExpired ? (
                                    <Chip tone="amber" dot>
                                        Expired
                                    </Chip>
                                ) : null
                            }
                        />
                        {!GMAIL_SYNC_READY ? (
                            <>
                                <p className="text-[13px] leading-5 text-ink-3">
                                    We&apos;re polishing inbox scanning so it picks up interview invites and status
                                    updates reliably. You&apos;ll be able to connect Gmail here soon.
                                </p>
                                <Button className="w-full" disabled aria-disabled="true" title="Coming soon">
                                    <GoogleIcon />
                                    Connect Gmail
                                </Button>
                            </>
                        ) : (
                            <>
                                {gmailConnected && (
                                    <div className="flex items-center gap-3 rounded-[10px] bg-soft px-3.5 py-3">
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-sm font-medium text-ink">{user?.google_account?.email}</div>
                                            <div className="mt-px text-xs text-ink-3">
                                                {gmailExpired
                                                    ? "Session expired. Reconnect to resume scanning."
                                                    : `Last synced ${formatDay(user?.google_account?.last_synced_at) || "never"}`}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label="Disconnect Google"
                                            onClick={() => setConfirmDisconnect(true)}
                                            disabled={isConnectingGmail}
                                            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-4 hover:bg-danger-bg hover:text-danger disabled:opacity-50"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                )}
                                {!gmailConnected || gmailExpired ? (
                                    <Button className="w-full" onClick={handleConnectGmail} loading={isConnectingGmail}>
                                        {!isConnectingGmail && <GoogleIcon />}
                                        Sign in with Google
                                    </Button>
                                ) : (
                                    <Button
                                        variant="primary"
                                        className="w-full"
                                        icon={Zap}
                                        onClick={handleSyncGmail}
                                        loading={isConnectingGmail}
                                    >
                                        Sync inbox now
                                    </Button>
                                )}
                            </>
                        )}
                        <p className="text-xs leading-4 text-ink-4">Secure OAuth 2.0 · read-only access</p>
                    </Card>

                    {/* Social bios */}
                    <Card className="space-y-3.5 p-5">
                        <CardHead title="Social bios" subtitle="AI bios for each platform, from your CV" />
                        <div className="grid grid-cols-3 gap-2">
                            {PLATFORMS.filter((p) => p.key !== "upwork").map((p) => (
                                <Button
                                    key={p.key}
                                    size="sm"
                                    className="h-[34px] w-full rounded-[10px]"
                                    onClick={() => openBios(p.key)}
                                    disabled={cvs.length === 0 || isGeneratingBios}
                                >
                                    {p.label}
                                </Button>
                            ))}
                        </div>
                        <p className="text-xs leading-4 text-ink-4">
                            {cvs.length === 0
                                ? "Upload a resume first."
                                : isGeneratingBios
                                  ? "Writing your bios…"
                                  : biosData
                                    ? "Ready, including an Upwork overview."
                                    : "Includes an Upwork overview too."}
                        </p>
                    </Card>

                    {/* Chrome extension */}
                    <Card className="flex items-center gap-3 p-5">
                        <span
                            className={cn(
                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]",
                                extensionAdded ? "bg-ok-bg text-ok" : "bg-brand-50 text-brand"
                            )}
                        >
                            {extensionAdded ? <Check className="h-[18px] w-[18px]" /> : <Puzzle className="h-[18px] w-[18px]" />}
                        </span>
                        <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold leading-5 text-ink">Chrome extension</div>
                            <div className="mt-px text-[13px] leading-[18px] text-ink-3">
                                {extensionAdded ? "Added · saves jobs from 50+ boards" : "Save jobs in one click"}
                            </div>
                        </div>
                        <a
                            href={CHROME_STORE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={markExtension}
                            className={cn(
                                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors",
                                extensionAdded
                                    ? "text-ink-3 hover:bg-soft hover:text-ink"
                                    : "border border-line-strong bg-white text-ink hover:bg-soft"
                            )}
                        >
                            {extensionAdded ? "Open" : "Add"}
                            <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                    </Card>
                </div>
            </div>

            <BiosModal
                data={biosData}
                platform={biosPlatform}
                onPlatform={setBiosPlatform}
                onClose={() => setBiosPlatform(null)}
                onRegenerate={() => handleGenerateBios()}
                regenerating={isGeneratingBios}
                source={activeCv?.filename}
            />

            <CVPreviewModal cv={previewCv} onClose={() => setPreviewCv(null)} />

            <ConfirmModal
                isOpen={!!cvToDelete}
                onClose={() => setCvToDelete(null)}
                onConfirm={confirmDelete}
                title="Delete this resume?"
                description={`"${cvToDelete?.filename || cvToDelete?.profile_name || "This resume"}" will be removed from every AI tool. This can't be undone.`}
                confirmLabel="Delete"
            />

            <ConfirmModal
                isOpen={confirmDisconnect}
                onClose={() => setConfirmDisconnect(false)}
                onConfirm={handleDisconnectGmail}
                title="Disconnect Google?"
                description="Email syncing will stop until you reconnect."
                confirmLabel="Disconnect"
                isLoading={isConnectingGmail}
            />
        </div>
    );
}

/* ---------- bios modal ---------- */

function BiosModal({
    data,
    platform,
    onPlatform,
    onClose,
    onRegenerate,
    regenerating,
    source,
}: {
    data: any;
    platform: Platform | null;
    onPlatform: (p: Platform) => void;
    onClose: () => void;
    onRegenerate: () => void;
    regenerating: boolean;
    source?: string;
}) {
    const open = Boolean(data && platform);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    const available = PLATFORMS.filter((p) => data?.[p.key]);
    const current = platform && data?.[platform] ? platform : available[0]?.key;
    const meta = PLATFORMS.find((p) => p.key === current);
    const value = current ? data?.[current] : null;
    const parts: [string, string][] =
        value == null ? [] : typeof value === "string" ? [["bio", value]] : Object.entries(value).map(([k, v]) => [k, String(v ?? "")]);
    const allText = parts.length === 1 ? parts[0][1] : parts.map(([k, v]) => `${humanise(k)}\n${v}`).join("\n\n");

    return (
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-night/40 backdrop-blur-sm"
                    />
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="bios-title"
                        initial={{ opacity: 0, scale: 0.97, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97, y: 12 }}
                        transition={{ duration: 0.18 }}
                        className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_64px_-24px_rgba(29,29,39,0.35)]"
                    >
                        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                            <div className="min-w-0">
                                <h2 id="bios-title" className="text-base font-semibold leading-[22px] text-ink">
                                    Social bios
                                </h2>
                                <p className="mt-0.5 truncate text-[13px] leading-[18px] text-ink-3">
                                    {source ? `Written from ${source}` : "Written from your default resume"}
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <Button size="sm" icon={RefreshCw} onClick={onRegenerate} loading={regenerating}>
                                    Regenerate
                                </Button>
                                <button
                                    type="button"
                                    aria-label="Close"
                                    onClick={onClose}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-3 hover:bg-soft hover:text-ink"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="space-y-4 overflow-y-auto p-5">
                            {available.length > 1 && current && (
                                <Segmented
                                    full
                                    options={available.map((p) => ({ value: p.key, label: p.label }))}
                                    value={current}
                                    onChange={onPlatform}
                                />
                            )}

                            {parts.length === 0 ? (
                                <p className="text-sm text-ink-3">No bio came back for this platform. Try regenerating.</p>
                            ) : (
                                parts.map(([key, text]) => (
                                    <div key={key} className="space-y-2">
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-4">
                                                {parts.length === 1 ? `${meta?.label ?? ""} bio` : humanise(key)}
                                            </span>
                                            <span className="font-mono text-[11px] text-ink-4">{text.length} chars</span>
                                        </div>
                                        <div className="group relative rounded-xl bg-soft p-4">
                                            <p className="whitespace-pre-wrap pr-8 text-sm leading-[22px] text-ink-2">{text}</p>
                                            <button
                                                type="button"
                                                aria-label={`Copy ${humanise(key)}`}
                                                onClick={() => copy(text, `${meta?.label ?? ""} ${parts.length === 1 ? "bio" : humanise(key).toLowerCase()} copied`)}
                                                className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-md text-ink-4 hover:bg-white hover:text-ink"
                                            >
                                                <Copy className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {parts.length > 1 && (
                            <div className="flex justify-end border-t border-line px-5 py-3.5">
                                <Button size="sm" variant="primary" icon={Copy} onClick={() => copy(allText, `${meta?.label ?? ""} bio copied`)}>
                                    Copy all
                                </Button>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
