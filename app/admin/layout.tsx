"use client";

import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { Header } from "@/components/dashboard/Header";
import { Button } from "@/components/dashboard/ui";
import { useAuthStore } from "@/app/store/authStore";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { useState, useEffect } from "react";
import api from "@/app/lib/api";

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { user, isLoggedIn, token, _hasHydrated, setAuth } = useAuthStore();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [hasSynced, setHasSynced] = useState(false);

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

    // Wait for hydration
    if (!_hasHydrated) return null;

    // Protection: Must be logged in and must be an admin
    if (!isLoggedIn || !token || (user && user.role !== 'admin')) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
                <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center">
                    <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-danger-bg">
                        <ShieldAlert className="h-6 w-6 text-danger" />
                    </div>
                    <h2 className="mb-2 text-[28px] font-medium leading-[34px] tracking-[-0.025em] text-ink">Admins only</h2>
                    <p className="mx-auto mb-7 max-w-sm text-sm leading-[22px] text-ink-3">
                        Your account doesn&apos;t have access to the admin portal. Head back to your dashboard to carry on.
                    </p>
                    <Button href="/dashboard" variant="primary" size="lg" icon={ArrowLeft} className="w-full">
                        Back to dashboard
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-canvas">
            <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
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
