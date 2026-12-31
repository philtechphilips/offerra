"use client";

import { Sidebar } from "@/components/dashboard/Sidebar";
import { Header } from "@/components/dashboard/Header";
import { useAuthStore } from "@/app/store/authStore";
import { Mail } from "lucide-react";
import { Button } from "@/components/dashboard/ui";
import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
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
    const router = useRouter();
    const pathname = usePathname();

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
            toast.success("Link sent. Check your inbox.");
        } catch (err) {
            toast.error("That didn’t send. Try again in a minute.");
        } finally {
            setResending(false);
        }
    };

    const signedOut = _hasHydrated && (!isLoggedIn || !token);
    useEffect(() => {
        if (signedOut) router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
    }, [signedOut, router, pathname]);

    if (!_hasHydrated || signedOut) return null;

    // Unverified people can use the dashboard; a banner reminds them to confirm their email.
    const needsVerification = Boolean(user && !user.email_verified_at);

    return (
        <div className="flex h-dvh bg-canvas">
            <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                <Header onMenuClick={() => setSidebarOpen(true)} />
                <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 pb-16 sm:px-6 lg:px-10">
                    <div className="mx-auto w-full max-w-[1240px]">
                        <div className="pt-8">
                            {needsVerification && (
                                <div
                                    role="status"
                                    className="mb-6 flex flex-col gap-3 rounded-2xl bg-warn-bg px-5 py-4 sm:flex-row sm:items-center"
                                >
                                    <Mail className="hidden h-4 w-4 shrink-0 text-warn sm:block" />
                                    <p className="flex-1 text-[15px] leading-[22px] text-ink-2">
                                        <span className="font-medium text-ink">Confirm your email.</span> We sent a link to{" "}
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
