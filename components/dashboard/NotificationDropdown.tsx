import { useState, useEffect, useRef } from "react";
import { Bell, CheckCircle2, Info, AlertTriangle, XCircle, MoreVertical, CheckCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useNotificationStore, Notification } from "@/app/store/notificationStore";
import { cn } from "@/app/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
 
 function timeAgo(date: Date) {
     const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
     let interval = seconds / 31536000;
     if (interval > 1) return Math.floor(interval) + "y ago";
     interval = seconds / 2592000;
     if (interval > 1) return Math.floor(interval) + "mo ago";
     interval = seconds / 86400;
     if (interval > 1) return Math.floor(interval) + "d ago";
     interval = seconds / 3600;
     if (interval > 1) return Math.floor(interval) + "h ago";
     interval = seconds / 60;
     if (interval > 1) return Math.floor(interval) + "m ago";
     return "just now";
 }

export function NotificationDropdown() {
    const { notifications, unreadCount, fetchNotifications, markAsRead, markAllAsRead } = useNotificationStore();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const router = useRouter();

    useEffect(() => {
        fetchNotifications();
        // Poll every 1 minute
        const interval = setInterval(() => {
            fetchNotifications();
        }, 60000);
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const getIcon = (type: string) => {
        switch (type) {
            case 'success': return <CheckCircle2 className="h-4 w-4 text-ok" />;
            case 'warning': return <AlertTriangle className="h-4 w-4 text-warn" />;
            case 'error': return <XCircle className="h-4 w-4 text-danger" />;
            default: return <Info className="h-4 w-4 text-brand" />;
        }
    };

    const handleMarkAsRead = (id: string) => {
        markAsRead(id);
    };

    const handleMarkAllRead = () => {
        markAllAsRead();
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button 
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Notifications"
                className={cn(
                    "relative flex h-[42px] w-[42px] items-center justify-center rounded-full border border-line bg-white text-ink-2 transition-colors hover:border-line-strong hover:text-ink",
                    isOpen && "border-line-strong text-ink"
                )}
            >
                <Bell className="h-[17px] w-[17px]" />
                {unreadCount > 0 && (
                    <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full border-2 border-white bg-brand" />
                )}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute right-0 z-[60] mt-2 w-80 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_48px_-16px_rgba(29,29,39,0.18)] sm:w-96"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-line px-5 py-4">
                            <div>
                                <h3 className="text-base font-semibold leading-[22px] text-ink">Notifications</h3>
                                <p className="mt-0.5 text-[13px] leading-[18px] text-ink-3">
                                    {unreadCount} unread
                                </p>
                            </div>
                            {unreadCount > 0 && (
                                <button 
                                    onClick={handleMarkAllRead}
                                    className="rounded-lg p-2 text-ink-3 transition-colors hover:bg-soft hover:text-brand"
                                    title="Mark all as read"
                                >
                                    <CheckCheck className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        {/* List */}
                        <div className="max-h-[420px] overflow-y-auto">
                            {(notifications?.length ?? 0) > 0 ? (
                                (notifications ?? []).map((n) => {
                                    const data = n?.data ?? ({} as Notification['data']);
                                    const created = n?.created_at ? new Date(n.created_at) : null;
                                    return (
                                    <div
                                        key={n.id}
                                        onClick={() => n.read_at === null && handleMarkAsRead(n.id)}
                                        className={cn(
                                            "relative flex cursor-pointer gap-3.5 border-b border-line px-5 py-4 transition-colors last:border-0 hover:bg-soft/60",
                                            !n.read_at && "bg-brand-50/40"
                                        )}
                                    >
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-soft">
                                            {getIcon(data.type || 'info')}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="mb-0.5 flex items-center justify-between gap-2">
                                                <h4 className="truncate text-sm font-medium leading-5 text-ink">
                                                    {data.title ?? 'Notification'}
                                                </h4>
                                                <span className="shrink-0 text-xs text-ink-4">
                                                    {created && !isNaN(created.getTime()) ? timeAgo(created) : ''}
                                                </span>
                                            </div>
                                            <p className="mb-1.5 text-[13px] leading-[18px] text-ink-3">
                                                {data.message ?? ''}
                                            </p>
                                            {data.action_url && (
                                                <Link
                                                    href={data.action_url}
                                                    className="inline-flex items-center text-[13px] font-medium text-brand hover:underline"
                                                >
                                                    View details
                                                </Link>
                                            )}
                                        </div>
                                        {!n.read_at && (
                                            <div className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-brand" />
                                        )}
                                    </div>
                                    );
                                })
                            ) : (
                                <div className="py-14 text-center">
                                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-soft">
                                        <Bell className="h-5 w-5 text-ink-4" />
                                    </div>
                                    <p className="text-sm text-ink-3">No new notifications</p>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="border-t border-line p-3 text-center">
                            <button
                                onClick={() => {
                                    setIsOpen(false);
                                    router.push("/dashboard/activity");
                                }}
                                className="text-[13px] font-medium text-brand hover:underline"
                            >
                                View all activity
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
