"use client";

import { useState, useEffect } from "react";
import { ExternalLink, Mail, Save, Unlink } from "lucide-react";
import { useAuthStore } from "@/app/store/authStore";
import { cn } from "@/app/lib/utils";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { useRouter } from "next/navigation";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Button, Card, Chip, PageHead, inputClass } from "@/components/dashboard/ui";

export default function SettingsPage() {
    const { user, setUser, clearAuth } = useAuthStore();
    const router = useRouter();
    const [isSaving, setIsSaving] = useState(false);
    const [confirmModal, setConfirmModal] = useState<{ title: string; description: string; confirmLabel?: string; onConfirm: () => void } | null>(null);
    const [isDeletingAccount, setIsDeletingAccount] = useState(false);
    
    // Form States
    const [name, setName] = useState(user?.name || "");
    const [headline, setHeadline] = useState(user?.professional_headline || "");
    const [aiTone, setAiTone] = useState(user?.ai_tone || "Professional");
    const [notifications, setNotifications] = useState(user?.notifications_enabled ?? true);

    // Sync from store if user changes
    useEffect(() => {
        if (user) {
            setName(user.name);
            setHeadline(user.professional_headline || "");
            setAiTone(user.ai_tone || "Professional");
            setNotifications(user.notifications_enabled ?? true);
        }
    }, [user]);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const response = await api.put("/user/settings", {
                name,
                professional_headline: headline,
                ai_tone: aiTone,
                notifications_enabled: notifications
            });
            const u = response.data?.user ?? response.data;
            if (u) setUser(u);
            toast.success("Settings updated successfully!");
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to update settings");
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteAccount = async () => {
        setConfirmModal(null);
        setIsDeletingAccount(true);
        try {
            await api.delete("/user");
            toast.success("Account deleted. Good luck with your journey!");
            clearAuth();
            router.push("/");
        } catch (err: any) {
            toast.error("Failed to delete account");
        } finally {
            setIsDeletingAccount(false);
        }
    };

    const handleToggleGmail = async () => {
        if (user?.google_account) {
            // Disconnect
            try {
                const response = await api.post("/auth/google/disconnect");
                const u = response.data?.user ?? response.data;
                if (u) setUser(u);
                toast.success("Gmail disconnected");
            } catch (err) {
                toast.error("Failed to disconnect Gmail");
            }
        } else {
            // Connect
            try {
                const response = await api.get("/auth/google/redirect");
                const url = response.data?.url;
                if (url) {
                    window.location.href = url;
                } else {
                    toast.error("Could not start Google connection.");
                }
            } catch (err) {
                toast.error("Failed to initiate Google connection");
            }
        }
    };

    return (
        <>
            <div className="space-y-8 pb-16">
                <PageHead
                    title="Settings"
                    subtitle="Your account, writing preferences and connected apps."
                    actions={
                        <Button variant="primary" icon={Save} loading={isSaving} onClick={handleSave}>
                            {isSaving ? "Saving…" : "Save changes"}
                        </Button>
                    }
                />

                <SettingsSection title="Account" description="Your name and the headline shown on your public profile.">
                    <Card className="space-y-5 p-5">
                        <div className="space-y-1.5">
                            <label htmlFor="settings-name" className={labelClass}>
                                Full name
                            </label>
                            <input
                                id="settings-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                autoComplete="name"
                                className={inputClass}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="settings-email" className={labelClass}>
                                Email
                            </label>
                            <input
                                id="settings-email"
                                type="email"
                                defaultValue={user?.email}
                                disabled
                                aria-describedby="settings-email-hint"
                                className={cn(inputClass, "cursor-not-allowed bg-soft text-ink-3")}
                            />
                            <p id="settings-email-hint" className="text-[13px] leading-[18px] text-ink-4">
                                Your sign-in email can&apos;t be changed here.
                            </p>
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="settings-headline" className={labelClass}>
                                Headline
                            </label>
                            <input
                                id="settings-headline"
                                type="text"
                                value={headline}
                                onChange={(e) => setHeadline(e.target.value)}
                                placeholder="e.g. Senior Software Engineer"
                                className={inputClass}
                            />
                        </div>
                    </Card>

                    {/*
                    Danger zone (account deletion) is temporarily disabled.
                    Re-enable this block when self-serve account deletion is ready.

                    <Card className="mt-4 flex flex-col gap-4 border-danger/20 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="text-sm font-semibold text-ink">Delete account</h3>
                            <p className="mt-1 text-[13px] leading-[18px] text-ink-3">
                                Removes your account, resumes and tracked jobs for good.
                            </p>
                        </div>
                        <Button
                            icon={Trash2}
                            loading={isDeletingAccount}
                            className="border-danger/30 text-danger hover:bg-danger-bg"
                            onClick={() => setConfirmModal({
                                title: "Delete account",
                                description: "This permanently deletes your account and all your data, including resumes and tracked jobs. This can't be undone.",
                                confirmLabel: "Delete account",
                                onConfirm: handleDeleteAccount,
                            })}
                        >
                            Delete account
                        </Button>
                    </Card>
                    */}
                </SettingsSection>

                <SettingsSection title="Writing tone" description="How you'd like AI-written text to sound.">
                    <Card className="p-5">
                        <div role="radiogroup" aria-label="Writing tone" className="grid gap-3 sm:grid-cols-2">
                            {TONES.map((t) => {
                                const active = t.value === aiTone;
                                return (
                                    <button
                                        key={t.value}
                                        type="button"
                                        role="radio"
                                        aria-checked={active}
                                        onClick={() => setAiTone(t.value)}
                                        className={cn(
                                            "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15",
                                            active ? "border-brand bg-brand-50" : "border-line hover:border-line-strong hover:bg-soft"
                                        )}
                                    >
                                        <span
                                            aria-hidden
                                            className={cn(
                                                "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                                                active ? "border-brand bg-brand" : "border-line-strong bg-white"
                                            )}
                                        >
                                            {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                                        </span>
                                        <span>
                                            <span className="block text-sm font-medium text-ink">{t.label}</span>
                                            <span className="mt-0.5 block text-[13px] leading-[18px] text-ink-3">{t.hint}</span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </Card>
                </SettingsSection>

                <SettingsSection title="Connected apps" description="Let Offerra read updates from the tools you already use.">
                    <IntegrationCard
                        name="Gmail sync"
                        status={user?.google_account ? "connected" : "disconnected"}
                        icon={Mail}
                        desc="Finds interview invites and status updates in your inbox and moves the job on your board."
                        onAction={handleToggleGmail}
                        isGoogle={true}
                        comingSoon={true}
                    />
                    <p className="mt-3 text-[13px] leading-[18px] text-ink-4">More apps are on the way.</p>
                </SettingsSection>
            </div>
            <ConfirmModal
                isOpen={!!confirmModal}
                onClose={() => setConfirmModal(null)}
                onConfirm={() => confirmModal?.onConfirm()}
                title={confirmModal?.title ?? ""}
                description={confirmModal?.description ?? ""}
                confirmLabel={confirmModal?.confirmLabel}
                isLoading={isDeletingAccount}
            />
        </>
    );
}

const labelClass = "text-[13px] font-medium leading-[18px] text-ink-2";

const TONES = [
    { value: "Professional", label: "Professional", hint: "Clear, polished and safe for any role." },
    { value: "Aggressive", label: "Bold", hint: "Confident and direct about what you bring." },
    { value: "Creative", label: "Creative", hint: "More personality, for startups and creative roles." },
    { value: "Concise", label: "Concise", hint: "Short and to the point." },
];

function SettingsSection({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
    return (
        <section className="grid gap-4 border-t border-line pt-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-10">
            <div>
                <h2 className="text-base font-semibold leading-[22px] tracking-[-0.01em] text-ink">{title}</h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-3">{description}</p>
            </div>
            <div className="min-w-0 max-w-[720px]">{children}</div>
        </section>
    );
}

function IntegrationCard({ name, status, icon: Icon, desc, onAction, isGoogle, comingSoon }: {
    name: string;
    status: "connected" | "disconnected";
    icon: React.ComponentType<{ className?: string }>;
    desc: string;
    onAction: () => void;
    isGoogle?: boolean;
    comingSoon?: boolean;
}) {
    const [isLoading, setIsLoading] = useState(false);

    const handleAction = async () => {
        setIsLoading(true);
        try {
            await onAction();
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft text-ink-2">
                    <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-ink">{name}</h3>
                        {comingSoon ? (
                            <Chip tone="amber">Coming soon</Chip>
                        ) : status === "connected" ? (
                            <Chip tone="green" dot>
                                Connected
                            </Chip>
                        ) : (
                            <Chip tone="gray">Not connected</Chip>
                        )}
                    </div>
                    <p className="mt-1 max-w-md text-[13px] leading-[18px] text-ink-3">{desc}</p>
                </div>
            </div>

            {comingSoon ? (
                <Button disabled aria-disabled="true" title="Coming soon" className="w-full sm:w-auto">
                    Connect
                </Button>
            ) : status === "connected" ? (
                <Button icon={Unlink} loading={isLoading} onClick={handleAction} className="w-full sm:w-auto">
                    Disconnect
                </Button>
            ) : (
                <Button
                    variant={isGoogle ? "secondary" : "primary"}
                    icon={isGoogle ? GoogleGlyph : ExternalLink}
                    loading={isLoading}
                    onClick={handleAction}
                    className="w-full sm:w-auto"
                >
                    {isGoogle ? "Connect with Google" : "Connect"}
                </Button>
            )}
        </Card>
    );
}

function GoogleGlyph({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden>
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
        </svg>
    );
}
