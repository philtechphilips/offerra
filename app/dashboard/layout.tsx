"use client";

import { Sidebar } from "@/components/dashboard/Sidebar";
import { Header } from "@/components/dashboard/Header";
import { useAuthStore } from "@/app/store/authStore";
import { Mail } from "lucide-react";
import { Button } from "@/components/dashboard/ui";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import api from "@/app/lib/api";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { user, isLoggedIn, token, _hasHydrated, setAuth } = useAuthStore();
    const [resending, setResending] = useState(false);
    const [hasSynced, setHasSynced] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        if (!_hasHydrated || !isLoggedIn || !token || hasSynced) return;

        const syncUser = async () => {
            try {
                const response = await api.get("/user");
                if (response.data && token) {
                    setAuth(response.data, token);
                }
                setHasSynced(true);
            } catch (err) {
                console.error("Failed to refresh user data:", err);
                setHasSynced(true);
            }
        };

        syncUser();
    }, [_hasHydrated, isLoggedIn, token, hasSynced, setAuth]);

    const handleResendVerification = async () => {
        if (resending) return;
        setResending(true);
        try {
            await api.post("/email/verification-notification");
            toast.success("Verification link sent to your email!");
        } catch (err) {
            toast.error("Failed to send verification link.");
        } finally {
            setResending(false);
        }
    };

    // Wait for hydration
    if (!_hasHydrated) return null;

    // Not logged in (handled by page.tsx too, but good for layout)
    if (!isLoggedIn || !token) return <>{children}</>;

    // Unverified people can use the dashboard; a banner reminds them to confirm their email.
    const needsVerification = Boolean(user && !user.email_verified_at);

    return (
        <div className="flex h-screen bg-canvas">
            <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 pb-12 sm:px-6 lg:px-10">
                    <div className="mx-auto w-full max-w-[1280px]">
                        <Header onMenuClick={() => setSidebarOpen(true)} />
                        <div className="pt-6">
                            {needsVerification && (
                                <div
                                    role="status"
                                    className="mb-6 flex flex-col gap-3 rounded-xl border border-warn-dot/25 bg-warn-bg px-4 py-3 sm:flex-row sm:items-center"
                                >
                                    <Mail className="hidden h-4 w-4 shrink-0 text-warn sm:block" />
                                    <p className="flex-1 text-sm leading-5 text-ink-2">
                                        <span className="font-medium text-ink">Please verify your email.</span> We sent a link to{" "}
                                        <span className="font-medium text-ink">{user?.email}</span>. You can keep using Offerra in the meantime.
                                    </p>
                                    <Button size="sm" loading={resending} onClick={handleResendVerification} className="self-start sm:self-auto">
                                        Resend link
                                    </Button>
                                </div>
                            )}
                            {children}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
