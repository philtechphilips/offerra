"use client";

import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import api from "@/app/lib/api";
import {
    Search,
    Trash2,
    SearchX,
    UserRound,
    ShieldCheck,
    Activity,
    Briefcase,
    Coins,
    CreditCard,
    Bell,
    Loader2,
    X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useAuthStore } from "@/app/store/authStore";
import { PaginationMeta } from "@/app/lib/pagination";
import { useInfiniteScroll } from "@/app/lib/useInfiniteScroll";
import { Button, Card, CardHead, Chip, EmptyState, PageHead, initials } from "@/components/dashboard/ui";

interface User {
    id: string;
    name: string;
    email: string;
    role: string;
    credits: number;
    created_at: string;
    job_applications_count: number;
}

interface ActivityItem {
    type: string;
    title: string;
    description: string;
    created_at: string;
    meta?: Record<string, any>;
}

const activityIcon: Record<string, ComponentType<{ className?: string }>> = {
    job: Briefcase,
    credit: Coins,
    payment: CreditCard,
    notification: Bell,
};

function formatJoined(value?: string) {
    if (!value) return "—";
    const d = new Date(value);
    return isNaN(d.getTime()) ? "—" : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function formatWhen(value?: string) {
    if (!value) return "";
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    return `${date}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}

export default function UserManagement() {
    const [users, setUsers] = useState<User[]>([]);
    const [pagination, setPagination] = useState<PaginationMeta | null>(null);
    const [loading, setLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
    const [isDeletingUser, setIsDeletingUser] = useState(false);
    const [isActivityOpen, setIsActivityOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [userTimeline, setUserTimeline] = useState<ActivityItem[]>([]);
    const [isLoadingActivity, setIsLoadingActivity] = useState(false);
    const currentUserId = useAuthStore((st) => st.user?.id);
    const [confirmModal, setConfirmModal] = useState<{ title: string; description: string; confirmLabel?: string; onConfirm: () => void } | null>(null);

    const fetchUsers = async (targetPage = 1, reset = false) => {
        if (reset || targetPage === 1) setLoading(true);
        else setIsLoadingMore(true);

        try {
            const response = await api.get("/admin/users", { params: { page: targetPage, per_page: 20, search } });
            const data = response.data ?? {};
            const fetchedUsers = Array.isArray(data.data) ? data.data : [];
            setUsers(prev => (targetPage === 1 ? fetchedUsers : [...prev, ...fetchedUsers]));
            const currentPage = Number(data.current_page ?? targetPage);
            const lastPage = Number(data.last_page ?? currentPage);
            setPagination({
                current_page: currentPage,
                last_page: lastPage,
                total: Number(data.total ?? fetchedUsers.length),
            });
            setHasMore(currentPage < lastPage);
        } catch (err) {
            console.error("Failed to fetch users", err);
            toast.error("Error loading users");
        } finally {
            setLoading(false);
            setIsLoadingMore(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchUsers(page, page === 1);
        }, 500);
        return () => clearTimeout(timer);
    }, [page, search]);

    const { sentinelRef } = useInfiniteScroll({
        hasMore,
        isLoading: loading || isLoadingMore,
        onLoadMore: () => {
            if (!pagination || !hasMore) return;
            setPage(prev => prev + 1);
        },
    });

    // Escape closes the activity panel.
    useEffect(() => {
        if (!isActivityOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsActivityOpen(false);
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isActivityOpen]);

    const handleUpdateRole = (userId: string, currentRole: string) => {
        // Removing your own admin role locks you out of this portal, so ask first.
        if (currentRole === "admin" && currentUserId != null && String(userId) === String(currentUserId)) {
            setConfirmModal({
                title: "Remove your own admin access?",
                description: "You'll lose access to the admin portal straight away. Another admin would have to give it back.",
                confirmLabel: "Remove my access",
                onConfirm: () => {
                    setConfirmModal(null);
                    doUpdateRole(userId, currentRole);
                },
            });
            return;
        }
        doUpdateRole(userId, currentRole);
    };

    const doUpdateRole = async (userId: string, currentRole: string) => {
        const nextRole = currentRole === 'admin' ? 'user' : 'admin';
        setUpdatingUserId(userId);
        try {
            await api.put(`/admin/users/${userId}/role`, { role: nextRole });
            setUsers(users.map(u => u.id === userId ? { ...u, role: nextRole } : u));
            toast.success(`User updated to ${nextRole}`);
        } catch (err) {
            toast.error("Failed to update user role");
        } finally {
            setUpdatingUserId(null);
        }
    };

    const handleUpdateCredits = async (userId: string, amount: number) => {
        try {
            await api.post(`/admin/users/${userId}/credits`, {
                amount,
                type: 'bonus',
                description: 'Admin bonus credits'
            });
            setUsers(users.map(u => u.id === userId ? { ...u, credits: u.credits + amount } : u));
            toast.success(`Added ${amount} credits to user`);
        } catch (err) {
            toast.error("Failed to update credits");
        }
    };

    const doDeleteUser = async (userId: string) => {
        setConfirmModal(null);
        setIsDeletingUser(true);
        try {
            await api.delete(`/admin/users/${userId}`);
            setUsers(users.filter(u => u.id !== userId));
            toast.success("User deleted successfully");
        } catch (err) {
            toast.error("Failed to delete user");
        } finally {
            setIsDeletingUser(false);
        }
    };

    const handleDeleteUser = (userId: string) => {
        setConfirmModal({
            title: "Delete user",
            description: "Are you sure you want to delete this user? This can't be undone.",
            confirmLabel: "Delete user",
            onConfirm: () => doDeleteUser(userId),
        });
    };

    const openUserActivity = async (user: User) => {
        setSelectedUser(user);
        setIsActivityOpen(true);
        setIsLoadingActivity(true);
        setUserTimeline([]);
        try {
            const response = await api.get(`/admin/users/${user.id}/activity`);
            setUserTimeline(response.data.timeline || []);
        } catch (err) {
            toast.error("Failed to load user activity");
        } finally {
            setIsLoadingActivity(false);
        }
    };

    const creditButton =
        "inline-flex h-6 items-center rounded-md border border-line bg-white px-1.5 font-mono text-[11px] font-medium text-ink-3 outline-none transition-colors hover:border-line-strong hover:bg-soft hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/15";

    return (
        <div className="space-y-6 pb-16">
            <PageHead
                title="Users"
                subtitle="Manage accounts, roles and credits."
                actions={
                    <div className="relative w-full sm:w-72">
                        <label htmlFor="admin-user-search" className="sr-only">
                            Search users
                        </label>
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
                        <input
                            id="admin-user-search"
                            type="text"
                            placeholder="Search name or email…"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                            className="h-[42px] w-full rounded-[10px] border border-line bg-white pl-10 pr-3.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-4 focus:border-brand focus:ring-4 focus:ring-brand/10"
                        />
                    </div>
                }
            />

            {/* User table */}
            <Card className="overflow-hidden">
                <CardHead
                    className="px-5 pb-3.5 pt-[18px]"
                    title="All users"
                    subtitle={
                        pagination
                            ? `${pagination.total.toLocaleString()} ${pagination.total === 1 ? "account" : "accounts"}${search ? ` matching “${search}”` : ""}`
                            : "Loading accounts…"
                    }
                />
                <div className="overflow-x-auto border-t border-line">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-line text-xs font-medium text-ink-4">
                                <th className="px-5 py-2.5 font-medium">User</th>
                                <th className="px-5 py-2.5 font-medium">Role</th>
                                <th className="px-5 py-2.5 text-right font-medium">Jobs</th>
                                <th className="px-5 py-2.5 font-medium">Credits</th>
                                <th className="px-5 py-2.5 font-medium">Joined</th>
                                <th className="px-5 py-2.5 text-right font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {users.length > 0 ? users.map((u) => (
                                <tr key={u.id} className="transition-colors hover:bg-canvas">
                                    <td className="px-5 py-3">
                                        <div className="flex items-center gap-3">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-deep">
                                                {initials(u?.name ?? "?")}
                                            </span>
                                            <div className="min-w-0">
                                                <div className="max-w-56 truncate font-medium text-ink">{u.name}</div>
                                                <div className="max-w-56 truncate text-xs text-ink-3">{u.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-5 py-3">
                                        {u.role === 'admin' ? (
                                            <Chip tone="blue" icon={ShieldCheck}>Admin</Chip>
                                        ) : (
                                            <Chip tone="gray" icon={UserRound}>
                                                <span className="capitalize">{u.role || "user"}</span>
                                            </Chip>
                                        )}
                                    </td>
                                    <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-[13px] font-medium text-ink">
                                        {u.job_applications_count}
                                    </td>
                                    <td className="px-5 py-3">
                                        <div className="flex items-center gap-2.5">
                                            <span className="min-w-12 font-mono text-[13px] font-medium text-ink">{(u.credits || 0).toLocaleString()}</span>
                                            <div className="flex gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => handleUpdateCredits(u.id, 100)}
                                                    aria-label={`Add 100 credits to ${u.name}`}
                                                    className={creditButton}
                                                >
                                                    +100
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleUpdateCredits(u.id, 500)}
                                                    aria-label={`Add 500 credits to ${u.name}`}
                                                    className={creditButton}
                                                >
                                                    +500
                                                </button>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="whitespace-nowrap px-5 py-3 text-ink-2">{formatJoined(u?.created_at)}</td>
                                    <td className="px-5 py-3">
                                        <div className="flex items-center justify-end gap-1.5">
                                            <Button size="sm" variant="secondary" icon={Activity} onClick={() => openUserActivity(u)}>
                                                Activity
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="secondary"
                                                onClick={() => handleUpdateRole(u.id, u.role)}
                                                loading={updatingUserId === u.id}
                                                className="min-w-[112px]"
                                            >
                                                {u.role === 'admin' ? "Remove admin" : "Make admin"}
                                            </Button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteUser(u.id)}
                                                aria-label={`Delete ${u.name}`}
                                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-4 outline-none transition-colors hover:bg-danger-bg hover:text-danger focus-visible:ring-4 focus-visible:ring-brand/15"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={6}>
                                        {loading ? (
                                            <div className="flex items-center justify-center py-16">
                                                <Loader2 className="h-6 w-6 animate-spin text-brand" aria-label="Loading users" />
                                            </div>
                                        ) : (
                                            <EmptyState icon={SearchX} title="No users found" body="Try a different name or email." />
                                        )}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {hasMore && (
                    <div ref={sentinelRef} className="flex items-center justify-center border-t border-line py-5">
                        {isLoadingMore && <Loader2 className="h-5 w-5 animate-spin text-brand" aria-label="Loading more users" />}
                    </div>
                )}
            </Card>

            <ConfirmModal
                isOpen={!!confirmModal}
                onClose={() => setConfirmModal(null)}
                onConfirm={() => confirmModal?.onConfirm()}
                title={confirmModal?.title ?? ""}
                description={confirmModal?.description ?? ""}
                confirmLabel={confirmModal?.confirmLabel}
                isLoading={isDeletingUser}
            />

            <AnimatePresence>
                {isActivityOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-night/40 backdrop-blur-sm"
                            onClick={() => setIsActivityOpen(false)}
                        />
                        <motion.div
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="user-activity-title"
                            initial={{ opacity: 0, scale: 0.97, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.97, y: 12 }}
                            transition={{ duration: 0.18 }}
                            className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_64px_-24px_rgba(29,29,39,0.35)]"
                        >
                            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-deep">
                                        {initials(selectedUser?.name)}
                                    </span>
                                    <div className="min-w-0">
                                        <h2 id="user-activity-title" className="truncate text-base font-semibold leading-[22px] text-ink">
                                            {selectedUser?.name}&apos;s activity
                                        </h2>
                                        <p className="truncate text-[13px] leading-[18px] text-ink-3">{selectedUser?.email}</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Close"
                                    onClick={() => setIsActivityOpen(false)}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-3 outline-none hover:bg-soft hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/15"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="overflow-y-auto">
                                {isLoadingActivity ? (
                                    <div className="flex items-center justify-center py-16">
                                        <Loader2 className="h-6 w-6 animate-spin text-brand" aria-label="Loading activity" />
                                    </div>
                                ) : userTimeline.length === 0 ? (
                                    <EmptyState icon={Activity} title="No recent activity" body="Nothing has been logged for this user yet." className="py-14" />
                                ) : (
                                    <ul className="divide-y divide-line">
                                        {userTimeline.map((item, idx) => {
                                            const Icon = activityIcon[item.type] ?? Activity;
                                            return (
                                                <li key={`${item.type}-${idx}`} className="flex items-start gap-3 px-5 py-3.5">
                                                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-soft text-ink-3">
                                                        <Icon className="h-4 w-4" />
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="text-[13px] leading-[18px] text-ink-3">{item.title}</div>
                                                        <div className="mt-0.5 text-sm font-medium leading-5 text-ink">{item.description}</div>
                                                    </div>
                                                    <span className="shrink-0 whitespace-nowrap pt-0.5 font-mono text-[11px] leading-4 text-ink-4">
                                                        {formatWhen(item.created_at)}
                                                    </span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
