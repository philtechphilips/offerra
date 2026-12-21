"use client";

import { useEffect, useState } from "react";
import api from "@/app/lib/api";
import { BarChart3, Building2 } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/app/lib/utils";
import { Card, CardHead, CompanyMark, EmptyState, PageHead, stageBar, stageLabel } from "@/components/dashboard/ui";

interface Distribution {
    status: string;
    total: number;
}

interface Company {
    company: string;
    total: number;
}

function JobsSkeleton() {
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
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="h-[320px] animate-pulse rounded-2xl bg-white" />
                <div className="h-[320px] animate-pulse rounded-2xl bg-white" />
            </div>
        </div>
    );
}

export default function JobAnalytics() {
    const [distribution, setDistribution] = useState<Distribution[]>([]);
    const [topCompanies, setTopCompanies] = useState<Company[]>([]);
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await api.get("/admin/stats");
                const data = response.data ?? {};
                setStats(data.stats ?? null);
                setDistribution(Array.isArray(data.distribution) ? data.distribution : []);
                setTopCompanies(Array.isArray(data.top_companies) ? data.top_companies : []);
            } catch (err) {
                console.error("Failed to fetch admin stats", err);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (loading) return <JobsSkeleton />;

    const num = (v: unknown) => {
        const n = Number(v);
        return Number.isFinite(n) ? n : 0;
    };
    const totalJobs = num(stats?.total_jobs);
    const activeUsers = num(stats?.active_users);
    const perUser = activeUsers > 0 ? (totalJobs / activeUsers).toFixed(1) : "—";
    const topMax = Math.max(0, ...topCompanies.map((c) => num(c.total)));

    const tiles = [
        { label: "Jobs tracked", value: totalJobs.toLocaleString(), caption: "All time" },
        { label: "Added in 30 days", value: `+${num(stats?.growth?.jobs_30d).toLocaleString()}`, caption: "New saves" },
        { label: "People tracking jobs", value: activeUsers.toLocaleString(), caption: "At least one job saved" },
        { label: "Jobs per person", value: perUser, caption: "Among people tracking" },
    ];

    return (
        <div className="space-y-6 pb-16">
            <PageHead title="Job analytics" subtitle="What people are tracking across Offerra." />

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {tiles.map((t) => (
                    <Card key={t.label} className="p-5">
                        <div className="text-sm leading-5 text-ink-3">{t.label}</div>
                        <div className="mt-1.5 truncate text-[28px] font-medium leading-9 tracking-[-0.02em] text-ink">{t.value}</div>
                        <div className="mt-1 text-[13px] font-medium leading-[18px] text-ink-4">{t.caption}</div>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Status breakdown */}
                <Card className="p-5">
                    <CardHead title="Jobs by stage" subtitle="Where every tracked job sits right now" />
                    {distribution.length === 0 ? (
                        <EmptyState icon={BarChart3} title="No jobs yet" body="Stages will show here once people start saving jobs." className="py-8" />
                    ) : (
                        <div className="mt-4 grid grid-cols-2 gap-3">
                            {distribution.map((item, i) => {
                                const share = Math.round((num(item.total) / (totalJobs || 1)) * 100);
                                return (
                                    <motion.div
                                        key={item.status}
                                        initial={{ opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                        className="rounded-xl bg-soft p-4"
                                    >
                                        <div className="flex items-center gap-2 text-[13px] font-medium leading-[18px] text-ink-2">
                                            <span className={cn("h-2 w-2 rounded-full", stageBar[item.status] ?? "bg-ink-4")} />
                                            {stageLabel[item.status] ?? item.status}
                                        </div>
                                        <div className="mt-2 flex items-baseline gap-2">
                                            <span className="text-2xl font-medium leading-8 tracking-[-0.02em] text-ink">{num(item.total).toLocaleString()}</span>
                                            <span className="font-mono text-xs text-ink-4">{share}%</span>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}
                </Card>

                {/* Company volume */}
                <Card className="p-5">
                    <CardHead title="Top companies" subtitle="Most-tracked employers, with their share of all jobs" />
                    {topCompanies.length === 0 ? (
                        <EmptyState icon={Building2} title="No companies yet" body="The most-tracked employers will show here." className="py-8" />
                    ) : (
                        <ol className="mt-4 space-y-4">
                            {topCompanies.map((company, i) => {
                                const percentage = Math.round((num(company.total) / (totalJobs || 1)) * 100);
                                const barWidth = Math.round((num(company.total) / (topMax || 1)) * 100);
                                return (
                                    <li key={company.company ?? i} className="flex items-center gap-3">
                                        <span className="w-5 shrink-0 font-mono text-xs text-ink-4">{String(i + 1).padStart(2, "0")}</span>
                                        <CompanyMark name={company.company} size={32} />
                                        <div className="min-w-0 flex-1 space-y-1.5">
                                            <div className="flex items-center justify-between gap-3 text-sm leading-5">
                                                <span className="truncate font-medium text-ink">{company.company || "Unknown"}</span>
                                                <span className="shrink-0 font-mono text-[13px] text-ink-3">
                                                    {num(company.total).toLocaleString()} {num(company.total) === 1 ? "job" : "jobs"}
                                                    <span className="text-ink-4"> · {percentage}%</span>
                                                </span>
                                            </div>
                                            <div className="h-1.5 w-full overflow-hidden rounded-[3px] bg-soft">
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${barWidth}%` }}
                                                    className="h-full rounded-[3px] bg-brand"
                                                />
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                </Card>
            </div>
        </div>
    );
}
