"use client";

import { useEffect, useState } from "react";
import api from "@/app/lib/api";
import { BarChart3, CreditCard, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/app/lib/utils";
import { Button, Card, CardHead, EmptyState, PageHead, stageBar, stageLabel } from "@/components/dashboard/ui";

interface Stats {
    total_users: number;
    total_jobs: number;
    recent_users_7d: number;
    active_users: number;
    total_revenue: number;
    monthly_revenue: number;
    growth: {
        users_30d: number;
        jobs_30d: number;
    };
}

interface Distribution {
    status: string;
    total: number;
}

interface Company {
    company: string;
    total: number;
}

interface PopularPlan {
    id: string;
    name: string;
    price_usd: number;
    credits: number;
    transactions_count: number;
}

interface DailyRevenue {
    date: string;
    total: number;
}

function OverviewSkeleton() {
    return (
        <div className="space-y-6">
            <div className="space-y-2 pt-3">
                <div className="h-9 w-40 animate-pulse rounded-lg bg-white" />
                <div className="h-4 w-64 animate-pulse rounded bg-white" />
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-[120px] animate-pulse rounded-2xl bg-white" />
                ))}
            </div>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                <div className="h-[300px] animate-pulse rounded-2xl bg-white xl:col-span-7" />
                <div className="h-[300px] animate-pulse rounded-2xl bg-white xl:col-span-5" />
            </div>
        </div>
    );
}

export default function AdminDashboard() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [distribution, setDistribution] = useState<Distribution[]>([]);
    const [topCompanies, setTopCompanies] = useState<Company[]>([]);
    const [popularPlans, setPopularPlans] = useState<PopularPlan[]>([]);
    const [dailyRevenue, setDailyRevenue] = useState<DailyRevenue[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await api.get("/admin/stats");
                const data = response.data ?? {};
                setStats(data.stats ?? null);
                setDistribution(Array.isArray(data.distribution) ? data.distribution : []);
                setTopCompanies(Array.isArray(data.top_companies) ? data.top_companies : []);
                setPopularPlans(Array.isArray(data.popular_plans) ? data.popular_plans : []);
                setDailyRevenue(Array.isArray(data.daily_revenue) ? data.daily_revenue : []);
            } catch (err) {
                console.error("Failed to fetch admin stats", err);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (loading) return <OverviewSkeleton />;

    const valueFormatter = (val: number | string | undefined | null, prefix?: string) => {
        if (val === undefined || val === null) return "0";
        const n = Number(val);
        return `${prefix || ""}${Number.isFinite(n) ? n.toLocaleString() : String(val)}`;
    };

    const statCards = [
        { label: "Total revenue", value: valueFormatter(stats?.total_revenue, "$"), caption: "All time", tone: "text-ink-4" },
        { label: "Revenue, 30 days", value: valueFormatter(stats?.monthly_revenue, "$"), caption: "Successful payments", tone: "text-ink-4" },
        { label: "Users", value: valueFormatter(stats?.total_users), caption: `+${valueFormatter(stats?.recent_users_7d)} this week`, tone: "text-ok" },
        { label: "Jobs tracked", value: valueFormatter(stats?.total_jobs), caption: `+${valueFormatter(stats?.growth?.jobs_30d)} in 30 days`, tone: "text-ok" },
    ];

    const safeDaily = (dailyRevenue ?? []).filter((d) => d && typeof d === "object");
    const totals = safeDaily.map((d) => Number(d?.total ?? 0));
    const maxRev = totals.length ? Math.max(...totals, 1) : 1;
    const recentDays = safeDaily.slice(-14);

    const formatDay = (value: string) => {
        const d = new Date(`${value}T00:00:00`);
        if (Number.isNaN(d.getTime())) return String(value ?? "").split("-").slice(1).join("/");
        return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    };

    return (
        <div className="space-y-6 pb-16">
            <PageHead title="Overview" subtitle="Users, jobs and revenue across Offerra." />

            {/* Stat tiles */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {statCards.map((card) => (
                    <Card key={card.label} className="p-5">
                        <div className="text-sm leading-5 text-ink-3">{card.label}</div>
                        <div className="mt-1.5 truncate text-[28px] font-medium leading-9 tracking-[-0.02em] text-ink">{card.value}</div>
                        <div className={cn("mt-1 text-[13px] font-medium leading-[18px]", card.tone)}>{card.caption}</div>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                {/* Job distribution by status */}
                <Card className="p-5 xl:col-span-7">
                    <CardHead title="Application funnel" subtitle="Jobs by stage, across all users" />
                    {distribution.length === 0 ? (
                        <EmptyState icon={BarChart3} title="No jobs yet" body="Stages will show here once people start saving jobs." className="py-8" />
                    ) : (
                        <div className="mt-5 space-y-4">
                            {distribution.map((item) => {
                                const percentage = Math.round((item.total / (stats?.total_jobs || 1)) * 100);
                                return (
                                    <div key={item.status} className="space-y-2">
                                        <div className="flex items-center justify-between gap-3 text-sm leading-5">
                                            <span className="flex items-center gap-2 font-medium text-ink">
                                                <span className={cn("h-2 w-2 rounded-full", stageBar[item.status] ?? "bg-ink-4")} />
                                                {stageLabel[item.status] ?? item.status}
                                            </span>
                                            <span className="font-mono text-[13px] text-ink-3">
                                                {Number(item.total).toLocaleString()} <span className="text-ink-4">· {percentage}%</span>
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-[3px] bg-soft">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${percentage}%` }}
                                                className={cn("h-full rounded-[3px]", stageBar[item.status] ?? "bg-brand")}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </Card>

                {/* Popular plans */}
                <Card className="p-5 xl:col-span-5">
                    <CardHead
                        title="Popular plans"
                        subtitle="By successful payments"
                        action={
                            <Button size="sm" href="/admin/billing">
                                Manage
                            </Button>
                        }
                    />
                    {popularPlans.length === 0 ? (
                        <EmptyState icon={CreditCard} title="No plans yet" body="Create a plan to start selling credits." className="py-8" />
                    ) : (
                        <ul className="mt-4 divide-y divide-line">
                            {popularPlans.map((plan) => (
                                <li key={plan.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0">
                                    <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-[10px] bg-soft px-2 font-mono text-xs font-medium text-ink-2">
                                        ${plan.price_usd}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-medium leading-5 text-ink">{plan.name}</span>
                                        <span className="block text-xs leading-4 text-ink-3">{plan.credits} credits</span>
                                    </span>
                                    <span className="shrink-0 text-right">
                                        <span className="block font-mono text-sm font-medium text-ink">{plan.transactions_count}</span>
                                        <span className="block text-xs leading-4 text-ink-4">{plan.transactions_count === 1 ? "sale" : "sales"}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>

            {/* Daily revenue trend */}
            {dailyRevenue.length > 0 && (
                <Card className="p-5">
                    <CardHead
                        title="Revenue"
                        subtitle="Daily totals on recent days with successful payments"
                        action={
                            <Button size="sm" href="/admin/billing">
                                Plans
                            </Button>
                        }
                    />
                    <div className="mt-8 flex h-44 items-end gap-[2px] sm:gap-2" role="list" aria-label="Daily revenue">
                        {recentDays.map((day, idx) => {
                            const total = Number(day?.total ?? 0);
                            const height = (total / maxRev) * 100;
                            const label = formatDay(String(day?.date ?? ""));
                            return (
                                <div
                                    key={`${day?.date ?? "day"}-${idx}`}
                                    role="listitem"
                                    aria-label={`${label}: $${total.toLocaleString()}`}
                                    className="group flex h-full min-w-0 flex-1 flex-col items-center gap-2"
                                >
                                    <div className="flex w-full flex-1 items-end justify-center">
                                        <motion.div
                                            initial={{ height: 0 }}
                                            animate={{ height: `${height}%` }}
                                            className={cn(
                                                "relative min-h-1.5 w-full max-w-10 rounded-md transition-colors group-hover:bg-brand",
                                                idx === recentDays.length - 1 ? "bg-brand" : "bg-brand-200"
                                            )}
                                        >
                                            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-night px-2 py-1 font-mono text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                                                ${total.toLocaleString()}
                                            </span>
                                        </motion.div>
                                    </div>
                                    <span className="w-full truncate text-center text-[10px] leading-4 text-ink-4 sm:text-xs" aria-hidden>
                                        <span className="sm:hidden">{label.split(" ")[0]}</span>
                                        <span className="hidden sm:inline">{label}</span>
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </Card>
            )}

            {/* Growth */}
            <div className="flex flex-col gap-6 rounded-2xl bg-night p-7 text-white md:flex-row md:items-center">
                <div className="min-w-0 flex-1 space-y-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-[9px] py-1 text-xs font-medium leading-4 text-white">
                        <TrendingUp className="h-3 w-3" />
                        Last 30 days
                    </span>
                    <h2 className="text-[22px] font-medium leading-7 tracking-[-0.01em]">Recent growth</h2>
                    <p className="max-w-[420px] text-sm leading-[21px] text-white/70">
                        New sign-ups and jobs saved in the past 30 days.{" "}
                        {stats?.active_users != null && (
                            <>
                                {Number(stats.active_users).toLocaleString()} people have saved at least one job.
                            </>
                        )}
                    </p>
                </div>
                <div className="grid shrink-0 grid-cols-2 gap-3 md:w-[360px]">
                    <div className="rounded-xl bg-white/10 p-4">
                        <div className="text-[13px] leading-[18px] text-white/60">New users</div>
                        <div className="mt-1 text-[28px] font-medium leading-9 tracking-[-0.02em]">+{valueFormatter(stats?.growth?.users_30d)}</div>
                    </div>
                    <div className="rounded-xl bg-white/10 p-4">
                        <div className="text-[13px] leading-[18px] text-white/60">New jobs</div>
                        <div className="mt-1 text-[28px] font-medium leading-9 tracking-[-0.02em]">+{valueFormatter(stats?.growth?.jobs_30d)}</div>
                    </div>
                </div>
            </div>
        </div>
    );
}
