"use client";

import { Sidebar } from "@/components/dashboard/Sidebar";
import { Header } from "@/components/dashboard/Header";
import { useAuthStore } from "@/app/store/authStore";
import { motion } from "framer-motion";
import { Mail, ArrowUpRight } from "lucide-react";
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

    // Verification check
    if (user && !user.email_verified_at) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center"
                >
                    <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-warn-bg">
                        <Mail className="h-6 w-6 text-warn" />
                    </div>
                    <h2 className="mb-2 text-[28px] font-medium leading-[34px] tracking-[-0.025em] text-ink">Verify your email</h2>
                    <p className="mx-auto mb-7 max-w-sm text-sm leading-[22px] text-ink-3">
                        We sent a verification link to <span className="font-medium text-ink">{user?.email}</span>.
                        Click it to get started.
                    </p>

                    <div className="space-y-3">
                        <button
                            onClick={handleResendVerification}
                            disabled={resending}
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-brand text-sm font-medium text-white transition-colors hover:bg-brand-deep disabled:opacity-50"
                        >
                            {resending ? "Sending…" : "Resend verification link"}
                            <ArrowUpRight className="h-4 w-4" />
                        </button>

                        <button
                            onClick={() => {
                                localStorage.removeItem('offerra-auth');
                                window.location.href = '/login';
                            }}
                            className="h-12 w-full rounded-[10px] border border-line-strong bg-white text-sm font-medium text-ink transition-colors hover:bg-soft"
                        >
                            Return to login
                        </button>
                    </div>

                    <p className="mt-8 text-[13px] text-ink-4">
                        Need help? hello@offerra.click
                    </p>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-canvas">
            <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 pb-12 sm:px-6 lg:px-10">
                    <div className="mx-auto w-full max-w-[1280px]">
                        <Header onMenuClick={() => setSidebarOpen(true)} />
                        <div className="pt-6">{children}</div>
                    </div>
                </main>
            </div>
        </div>
    );
}
