"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { daysFromToday, parseDay } from "@/app/lib/jobs";
import { cn } from "@/app/lib/utils";
import { useNotificationStore, type Notification } from "@/app/store/notificationStore";
import { Button, EmptyState, PageHead, Segmented } from "@/components/dashboard/ui";

function dayName(value: string) {
    const date = parseDay(value)!;
    const diff = daysFromToday(date);
    if (diff === 0) return "Today";
    if (diff === -1) return "Yesterday";
    return date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
}

export default function ActivityPage() {
    const { markAsRead, markAllAsRead, deleteNotification } = useNotificationStore();
    const [items, setItems] = useState<Notification[] | null>(null);
    const [filter, setFilter] = useState<"all" | "unread">("all");
    const [page, setPage] = useState(1);
    const [more, setMore] = useState(false);
    const [unread, setUnread] = useState(0);
    const [busy, setBusy] = useState(false);

    const load = useCallback(
        async (next: number) => {
            setBusy(true);
            try {
                const res = await api.get("/notifications", { params: { paginate: "true", per_page: 30, page: next, ...(filter === "unread" ? { filter } : {}) } });
                const list: Notification[] = res.data?.data ?? [];
                setItems((prev) => (next === 1 ? list : [...(prev ?? []), ...list]));
                setPage(next);
                setMore(Boolean(res.data?.meta?.has_more));
                setUnread(Number(res.data?.unread_count ?? 0));
            } catch {
                setItems((prev) => prev ?? []);
                toast.error("Your activity didn’t load. Try again.");
            } finally {
                setBusy(false);
            }
        },
        [filter]
    );

    useEffect(() => {
        load(1);
    }, [load]);

    const read = (n: Notification) => {
        if (n.read_at) return;
        markAsRead(n.id);
        setItems((list) => list?.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)) ?? null);
        setUnread((c) => Math.max(0, c - 1));
    };

    const days: [string, Notification[]][] = [];
    for (const n of items ?? []) {
        const name = dayName(n.created_at);
        const last = days[days.length - 1];
        if (last?.[0] === name) last[1].push(n);
        else days.push([name, [n]]);
    }

    return (
        <div className="space-y-9">
            <PageHead
                title="Activity"
                subtitle="Reminders, and work Offerra has finished for you."
                actions={
                    <>
                        <Segmented
                            value={filter}
                            onChange={setFilter}
                            options={[
                                { value: "all", label: "Everything" },
                                { value: "unread", label: unread ? `Unread (${unread})` : "Unread" },
                            ]}
                        />
                        {unread > 0 && (
                            <Button
                                icon={CheckCheck}
                                onClick={async () => {
                                    await markAllAsRead();
                                    load(1);
                                }}
                            >
                                Mark all read
                            </Button>
                        )}
                    </>
                }
            />

            {items === null ? (
                <div className="h-72 animate-pulse rounded-[22px] bg-soft" />
            ) : items.length === 0 ? (
                <EmptyState icon={Bell} title={filter === "unread" ? "You’re all caught up" : "Nothing yet"} body="Set a date on any job and the reminder lands here on the day." className="rounded-[26px] bg-soft py-20" />
            ) : (
                <div className="max-w-[820px] space-y-10">
                    {days.map(([name, list]) => (
                        <section key={name}>
                            <h2 className="font-display text-[19px] font-medium tracking-[-0.015em] text-ink">{name}</h2>
                            <ul className="mt-3 divide-y divide-line border-y border-line">
                                {list.map((n) => (
                                    <li key={n.id} className="group flex items-start gap-4 py-4">
                                        <span className={cn("mt-2 h-2 w-2 shrink-0 rounded-full", n.read_at ? "bg-line-strong" : "bg-brand")} />
                                        <Link href={n.data?.action_url || "/dashboard"} onClick={() => read(n)} className="min-w-0 flex-1 rounded-lg outline-none focus-visible:ring-4 focus-visible:ring-brand/15">
                                            <span className="block text-base font-medium leading-6 text-ink group-hover:text-brand">{n.data?.title}</span>
                                            <span className="block text-[15px] leading-[23px] text-ink-3">{n.data?.message}</span>
                                        </Link>
                                        <button
                                            aria-label={`Remove ${n.data?.title}`}
                                            onClick={() => {
                                                deleteNotification(n.id);
                                                setItems((l) => l?.filter((x) => x.id !== n.id) ?? null);
                                            }}
                                            className="rounded-lg p-2 text-ink-4 outline-none hover:bg-soft hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/15"
                                        >
                                            <X className="h-[18px] w-[18px]" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                    {more && (
                        <Button onClick={() => load(page + 1)} disabled={busy}>
                            {busy && <Loader2 className="h-[18px] w-[18px] animate-spin" />}
                            Show older
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
