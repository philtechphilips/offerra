"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
    AlertTriangle,
    ArrowUpRight,
    Bell,
    Check,
    CheckCheck,
    CheckCircle2,
    Info,
    Loader2,
    Trash2,
    XCircle,
} from "lucide-react";
import api from "@/app/lib/api";
import { cn } from "@/app/lib/utils";
import { toast } from "sonner";
import { useNotificationStore, type Notification } from "@/app/store/notificationStore";
import { Button, Card, Chip, EmptyState, PageHead, Segmented } from "@/components/dashboard/ui";

type Filter = "all" | "unread" | "info" | "success" | "warning" | "error";

interface Meta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    has_more: boolean;
}

const PER_PAGE = 20;

const FILTERS: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "unread", label: "Unread" },
    { id: "success", label: "Success" },
    { id: "info", label: "Info" },
    { id: "warning", label: "Warning" },
    { id: "error", label: "Error" },
];

function timeAgo(date: Date) {
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo ago`;
    return `${Math.floor(months / 12)}y ago`;
}

const TYPE_STYLE: Record<string, { icon: React.ComponentType<{ className?: string }>; well: string; tone: "green" | "amber" | "red" | "blue"; label: string }> = {
    success: { icon: CheckCircle2, well: "bg-ok-bg text-ok", tone: "green", label: "Success" },
    warning: { icon: AlertTriangle, well: "bg-warn-bg text-warn", tone: "amber", label: "Warning" },
    error: { icon: XCircle, well: "bg-danger-bg text-danger", tone: "red", label: "Error" },
    info: { icon: Info, well: "bg-brand-50 text-brand", tone: "blue", label: "Info" },
};

export default function ActivityPage() {
    const { markAsRead, markAllAsRead, deleteNotification, fetchNotifications } = useNotificationStore();

    const [items, setItems] = useState<Notification[]>([]);
    const [meta, setMeta] = useState<Meta | null>(null);
    const [filter, setFilter] = useState<Filter>("all");
    const [unreadCount, setUnreadCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

    const observerTarget = useRef<HTMLDivElement>(null);

    const fetchPage = useCallback(async (page: number, currentFilter: Filter) => {
        const params: Record<string, string | number> = {
            paginate: "true",
            per_page: PER_PAGE,
            page,
        };
        if (currentFilter !== "all") params.filter = currentFilter;

        const res = await api.get("/notifications", { params });
        return {
            data: (res.data?.data || []) as Notification[],
            meta: res.data?.meta as Meta,
            unread: Number(res.data?.unread_count || 0),
        };
    }, []);

    const refresh = useCallback(async (currentFilter: Filter) => {
        setIsLoading(true);
        try {
            const result = await fetchPage(1, currentFilter);
            setItems(result.data);
            setMeta(result.meta);
            setUnreadCount(result.unread);
        } catch (err) {
            console.error("Failed to load activity", err);
            toast.error("Could not load activity. Please try again.");
        } finally {
            setIsLoading(false);
        }
    }, [fetchPage]);

    useEffect(() => {
        refresh(filter);
    }, [filter, refresh]);

    const loadMore = useCallback(async () => {
        if (!meta?.has_more || isLoadingMore) return;
        setIsLoadingMore(true);
        try {
            const result = await fetchPage(meta.current_page + 1, filter);
            setItems((prev) => [...prev, ...result.data]);
            setMeta(result.meta);
            setUnreadCount(result.unread);
        } catch (err) {
            console.error("Failed to load more activity", err);
        } finally {
            setIsLoadingMore(false);
        }
    }, [meta, isLoadingMore, fetchPage, filter]);

    useEffect(() => {
        const node = observerTarget.current;
        if (!node) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) loadMore();
            },
            { rootMargin: "120px", threshold: 0.1 }
        );
        observer.observe(node);
        return () => observer.unobserve(node);
    }, [loadMore]);

    const handleMarkAsRead = async (id: string) => {
        const target = items.find((n) => n.id === id);
        if (!target || target.read_at) return;
        await markAsRead(id);
        setItems((prev) =>
            prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
    };

    const handleMarkAllRead = async () => {
        if (unreadCount === 0) return;
        await markAllAsRead();
        const stamp = new Date().toISOString();
        setItems((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? stamp })));
        setUnreadCount(0);
        toast.success("All notifications marked as read.");
    };

    const handleDelete = async (id: string) => {
        setPendingDeleteId(id);
        const target = items.find((n) => n.id === id);
        const wasUnread = target && target.read_at === null;
        try {
            await deleteNotification(id);
            setItems((prev) => prev.filter((n) => n.id !== id));
            if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
            setMeta((prev) => (prev ? { ...prev, total: Math.max(0, prev.total - 1) } : prev));
            await fetchNotifications();
            toast.success("Notification removed.");
        } catch (err) {
            console.error("Failed to delete notification", err);
            toast.error("Could not delete notification.");
        } finally {
            setPendingDeleteId(null);
        }
    };

    const total = meta?.total ?? items.length;

    const summaryLine = useMemo(() => {
        if (filter === "unread") return `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`;
        return `${total} notification${total === 1 ? "" : "s"} · ${unreadCount} unread`;
    }, [filter, total, unreadCount]);

    return (
        <div className="space-y-6 pb-16">
            <PageHead
                title="Activity"
                subtitle={isLoading && !meta ? "Your notifications and updates." : summaryLine}
                actions={
                    <Button icon={CheckCheck} onClick={handleMarkAllRead} disabled={unreadCount === 0}>
                        Mark all read
                    </Button>
                }
            />

            <div className="-mx-1 overflow-x-auto px-1 pb-1 no-scrollbar">
                <Segmented options={FILTERS.map((f) => ({ value: f.id, label: f.label }))} value={filter} onChange={setFilter} />
            </div>

            <Card className="overflow-hidden">
                {isLoading ? (
                    <div aria-busy="true" aria-label="Loading activity" className="divide-y divide-line">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="flex gap-4 p-5">
                                <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-soft" />
                                <div className="flex-1 space-y-2 pt-1">
                                    <div className="h-3.5 w-1/3 animate-pulse rounded bg-soft" />
                                    <div className="h-3 w-2/3 animate-pulse rounded bg-soft" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : items.length === 0 ? (
                    <EmptyState
                        icon={Bell}
                        title={filter === "unread" ? "You're all caught up" : "Nothing here yet"}
                        body={
                            filter === "unread"
                                ? "No unread notifications."
                                : filter === "all"
                                  ? "Job updates and reminders will show up here."
                                  : "No notifications of this type."
                        }
                        className="py-16"
                    />
                ) : (
                    <ul className="divide-y divide-line">
                        <AnimatePresence initial={false}>
                            {items.map((n) => {
                                const data = n?.data ?? ({} as Notification["data"]);
                                const type = data.type || "info";
                                const style = TYPE_STYLE[type] ?? TYPE_STYLE.info;
                                const Icon = style.icon;
                                const isUnread = n.read_at === null;
                                const created = n?.created_at ? new Date(n.created_at) : null;
                                const validDate = created && !isNaN(created.getTime());
                                return (
                                    <motion.li
                                        key={n.id}
                                        layout
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.18 }}
                                        className={cn(
                                            "group relative flex gap-4 p-5 transition-colors",
                                            isUnread ? "bg-brand-50/50" : "hover:bg-soft/60"
                                        )}
                                    >
                                        {isUnread && <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-brand" />}
                                        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", style.well)}>
                                            <Icon className="h-[18px] w-[18px]" />
                                        </span>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-3">
                                                <h3 className="line-clamp-2 text-sm font-semibold leading-5 text-ink sm:line-clamp-1">
                                                    {isUnread && <span className="sr-only">Unread: </span>}
                                                    {data.title ?? "Notification"}
                                                </h3>
                                                <span className="shrink-0 whitespace-nowrap text-xs leading-5 text-ink-4 tabular-nums">
                                                    {validDate ? timeAgo(created!) : ""}
                                                </span>
                                            </div>
                                            {data.message && <p className="mt-0.5 text-[13px] leading-5 text-ink-3">{data.message}</p>}
                                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                                <Chip tone={style.tone}>{style.label}</Chip>
                                                {isUnread && (
                                                    <Chip tone="blue" dot>
                                                        New
                                                    </Chip>
                                                )}
                                                {data.action_url && (
                                                    <Link
                                                        href={data.action_url}
                                                        onClick={() => isUnread && handleMarkAsRead(n.id)}
                                                        className="inline-flex items-center gap-1 rounded-md px-1.5 text-[13px] font-medium leading-[22px] text-brand transition-colors hover:bg-brand-50"
                                                    >
                                                        View details
                                                        <ArrowUpRight className="h-3.5 w-3.5" />
                                                    </Link>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-start gap-1">
                                            {isUnread && (
                                                <button
                                                    onClick={() => handleMarkAsRead(n.id)}
                                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-4 transition-colors hover:bg-white hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15"
                                                    title="Mark as read"
                                                    aria-label="Mark as read"
                                                >
                                                    <Check className="h-4 w-4" />
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDelete(n.id)}
                                                disabled={pendingDeleteId === n.id}
                                                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-4 transition-colors hover:bg-danger-bg hover:text-danger focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 disabled:opacity-50"
                                                title="Delete"
                                                aria-label="Delete notification"
                                            >
                                                {pendingDeleteId === n.id ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    <Trash2 className="h-4 w-4" />
                                                )}
                                            </button>
                                        </div>
                                    </motion.li>
                                );
                            })}
                        </AnimatePresence>
                    </ul>
                )}
                {!isLoading && items.length > 0 && (meta?.has_more || isLoadingMore) && (
                    <div ref={observerTarget} className="flex items-center justify-center border-t border-line py-5">
                        {isLoadingMore && (
                            <span className="flex items-center gap-2 text-[13px] text-ink-3">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Loading more…
                            </span>
                        )}
                    </div>
                )}
            </Card>
        </div>
    );
}
