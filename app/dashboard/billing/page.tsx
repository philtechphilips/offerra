"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Check, CreditCard, ShieldCheck, Sparkles, Clock, Activity } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/app/lib/utils";
import api from "@/app/lib/api";
import { useAuthStore } from "@/app/store/authStore";
import { Button, Card, CardHead, Chip, EmptyState, PageHead, Segmented } from "@/components/dashboard/ui";

interface Plan {
    id: string;
    name: string;
    description: string;
    price_usd: number;
    price_ngn: number;
    credits: number;
    features: string[];
    not_included?: string[];
    is_popular: boolean;
    is_active: boolean;
    btn_text: string;
}

interface Usage {
    cv_optimisations: number;
    letters_and_proposals: number;
    practice_sessions: number;
    documents_signed: number;
    since?: string | null;
}

const USAGE_TILES: { key: keyof Omit<Usage, "since">; label: string }[] = [
    { key: "cv_optimisations", label: "CV optimisations" },
    { key: "letters_and_proposals", label: "Cover letters & proposals" },
    { key: "practice_sessions", label: "Practice sessions" },
    { key: "documents_signed", label: "Documents signed" },
];

function formatDate(value?: string | null, withTime = false) {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    return withTime ? `${date}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : date;
}

export default function BillingPage() {
    return (
        <Suspense fallback={<BillingSkeleton />}>
            <BillingContent />
        </Suspense>
    );
}

function BillingSkeleton() {
    return (
        <div className="space-y-6">
            <div className="space-y-2 pt-3">
                <div className="h-9 w-40 animate-pulse rounded-lg bg-white" />
                <div className="h-4 w-64 animate-pulse rounded bg-white" />
            </div>
            <div className="h-[170px] animate-pulse rounded-2xl bg-white" />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-[120px] animate-pulse rounded-2xl bg-white" />
                ))}
            </div>
        </div>
    );
}

function BillingContent() {
    const { user, setUser } = useAuthStore();
    const searchParams = useSearchParams();
    const [plans, setPlans] = useState<Plan[]>([]);
    const [transactions, setTransactions] = useState<any[]>([]);
    const [creditLogs, setCreditLogs] = useState<any[]>([]);
    const [usage, setUsage] = useState<Usage | null>(null);
    const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
    const [region, setRegion] = useState<"global" | "nigeria">("global");
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    // One key per checkout choice, so a double-click or retry can't charge twice.
    const [idempotencyKey, setIdempotencyKey] = useState(() => `pay_${crypto.randomUUID()}`);
    const [activeHistoryTab, setActiveHistoryTab] = useState<"payments" | "usage">("payments");
    const [isFreeMode, setIsFreeMode] = useState(false);
    const [billingStatusLoaded, setBillingStatusLoaded] = useState(false);

    const choosePlan = (id: string) => {
        if (id === selectedPlanId) return;
        setSelectedPlanId(id);
        setIdempotencyKey(`pay_${crypto.randomUUID()}`);
    };

    const chooseRegion = (value: "global" | "nigeria") => {
        if (value === region) return;
        setRegion(value);
        setIdempotencyKey(`pay_${crypto.randomUUID()}`);
    };

    const refreshUser = async () => {
        try {
            const response = await api.get("/user");
            const u = response.data?.user ?? response.data;
            if (u) setUser(u);
        } catch (err) {
            console.error("Failed to refresh user", err);
        }
    };

    const fetchTransactions = async () => {
        try {
            const response = await api.get("/user/transactions");
            const list = response.data?.transactions;
            setTransactions(Array.isArray(list) ? list : []);
        } catch (err) {
            console.error("Failed to fetch transactions", err);
        }
    };

    const fetchCreditLogs = async () => {
        try {
            const response = await api.get("/user/credit-logs");
            const list = response.data?.logs;
            setCreditLogs(Array.isArray(list) ? list : []);
        } catch (err) {
            console.error("Failed to fetch credit logs", err);
        }
    };

    const fetchUsage = async () => {
        try {
            const response = await api.get("/user/usage");
            if (response.data && typeof response.data.cv_optimisations === "number") setUsage(response.data);
        } catch (err) {
            console.error("Failed to fetch usage", err);
        }
    };

    useEffect(() => {
        const status = searchParams.get("status") || searchParams.get("success");
        if (status === "success" || status === "true") {
            toast.success("Payment successful! Your plan has been updated.");
            refreshUser();
            fetchTransactions();
            window.history.replaceState({}, "", window.location.pathname);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams]);

    useEffect(() => {
        if (activeHistoryTab === "usage") fetchCreditLogs();
        else fetchTransactions();
    }, [activeHistoryTab]);

    const handlePayment = async () => {
        if (!activePlan) return;

        setIsProcessing(true);
        try {
            const response = await api.post(
                "/payments/initiate",
                { plan_id: activePlan.id, region },
                { headers: { "X-Idempotency-Key": idempotencyKey } }
            );

            const data = response.data ?? {};
            if (data.status === "disabled") {
                toast.info(data.message || "Offerra is fully free for now.");
                return;
            }

            if (data.authorization_url) {
                window.location.href = data.authorization_url;
            } else if (data.status === "success") {
                toast.success("Plan updated!");
                refreshUser();
                fetchTransactions();
            } else {
                toast.error("Failed to get checkout URL");
            }
        } catch (err: any) {
            console.error("Payment failed", err);
            toast.error(err.response?.data?.error || "Payment initialization failed");
        } finally {
            setIsProcessing(false);
        }
    };

    const fetchPlans = async () => {
        try {
            const response = await api.get("/plans");
            const list: Plan[] = Array.isArray(response.data)
                ? response.data
                : Array.isArray(response.data?.data)
                  ? response.data.data
                  : [];
            setPlans(list);
            if (list.length > 0) {
                const pro = list.find((p: Plan) => (p?.name ?? "").includes("Pro") || p?.is_popular);
                setSelectedPlanId(pro ? pro.id : list[0].id);
            }
        } catch (err) {
            console.error("Failed to fetch plans", err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchPlans();
        fetchTransactions();
        fetchUsage();

        (async () => {
            let billingEnabled = false;
            try {
                const response = await api.get("/settings/billing-status");
                billingEnabled = Boolean(response.data?.billing_enabled);
                setIsFreeMode(!billingEnabled);
            } catch (err) {
                console.error("Failed to fetch billing status", err);
            } finally {
                setBillingStatusLoaded(true);
            }

            // Only look up the region when there's something to pay for.
            if (!billingEnabled) return;
            try {
                const res = await fetch("https://ipapi.co/json/");
                const data = await res.json();
                if (data.country_code === "NG") setRegion("nigeria");
            } catch (err) {
                console.error("Location detection failed", err);
            }
        })();
    }, []);

    const activePlan = plans.find((p) => p?.id === selectedPlanId);
    const getPrice = (plan: Plan) => Number((region === "nigeria" ? plan?.price_ngn : plan?.price_usd) ?? 0);
    const symbol = region === "nigeria" ? "₦" : "$";
    const money = (n: number) => `${symbol}${n.toLocaleString()}`;

    if (isLoading || !billingStatusLoaded) return <BillingSkeleton />;

    const usageTiles = (caption: string) => (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {USAGE_TILES.map((t) => (
                <Card key={t.key} className="p-5">
                    <div className="text-sm leading-5 text-ink-3">{t.label}</div>
                    <div className="mt-1.5 text-[28px] font-medium leading-9 tracking-[-0.02em] text-ink">
                        {usage ? usage[t.key].toLocaleString() : "—"}
                    </div>
                    <div className="mt-1 text-[13px] font-medium leading-[18px] text-ok">{caption}</div>
                </Card>
            ))}
        </div>
    );

    const invoices = (
        <Card className={cn(transactions.length === 0 ? "" : "overflow-hidden")}>
            {transactions.length === 0 ? (
                <EmptyState
                    icon={CreditCard}
                    title="No invoices yet"
                    body="You haven't been charged. Invoices will appear here if that changes."
                    className="py-8"
                />
            ) : (
                <>
                    <CardHead className="px-5 pb-3.5 pt-[18px]" title="Invoices" subtitle={`${transactions.length} payment${transactions.length === 1 ? "" : "s"}`} />
                    <PaymentsTable transactions={transactions} />
                </>
            )}
        </Card>
    );

    if (isFreeMode) {
        return (
            <div className="space-y-6 pb-16">
                <PageHead title="Billing" subtitle="Your plan, usage and invoices." />

                <div className="flex flex-col gap-6 rounded-2xl bg-night p-7 text-white sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1 space-y-2.5">
                        <Chip tone="dark" icon={Sparkles}>
                            Current plan
                        </Chip>
                        <h2 className="text-[22px] font-medium leading-7 tracking-[-0.01em]">Free beta — every feature unlocked</h2>
                        <p className="max-w-[540px] text-sm leading-[21px] text-white/70">
                            No card, no credits, no caps while we polish pricing. We&apos;ll give you plenty of notice
                            before anything changes.
                        </p>
                    </div>
                    <div className="shrink-0 sm:text-right">
                        <div className="text-[40px] font-medium leading-[44px] tracking-[-0.02em]">$0</div>
                        <div className="text-[13px] text-white/60">per month</div>
                    </div>
                </div>

                {usageTiles("Unlimited during beta")}

                {invoices}
            </div>
        );
    }

    const credits = user?.credits ?? 0;

    return (
        <div className="space-y-6 pb-16">
            <PageHead
                title="Billing"
                subtitle="Your plan, usage and invoices."
                actions={
                    <Segmented
                        options={[
                            { value: "nigeria", label: "Nigeria · ₦" },
                            { value: "global", label: "Global · $" },
                        ]}
                        value={region}
                        onChange={chooseRegion}
                    />
                }
            />

            <div className="flex flex-col gap-6 rounded-2xl bg-night p-7 text-white sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 space-y-2.5">
                    <Chip tone="dark" icon={Sparkles}>
                        Current plan
                    </Chip>
                    <h2 className="text-[22px] font-medium leading-7 tracking-[-0.01em]">{user?.plan?.name || "Pay as you go"}</h2>
                    <p className="max-w-[540px] text-sm leading-[21px] text-white/70">
                        Credits power CV matching, rewrites, cover letters, proposals and practice. They never expire.
                    </p>
                </div>
                <div className="shrink-0 sm:text-right">
                    <div className="text-[40px] font-medium leading-[44px] tracking-[-0.02em]">{credits.toLocaleString()}</div>
                    <div className="text-[13px] text-white/60">credits left</div>
                </div>
            </div>

            {usageTiles("All time")}

            {/* Plans */}
            {plans.length > 0 && (
                <div role="radiogroup" aria-label="Top-up packs" className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {plans.map((plan) => {
                        const selected = selectedPlanId === plan.id;
                        return (
                            <div
                                key={plan.id}
                                role="radio"
                                aria-checked={selected}
                                tabIndex={0}
                                onClick={() => choosePlan(plan.id)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        choosePlan(plan.id);
                                    }
                                }}
                                className={cn(
                                    "flex cursor-pointer flex-col rounded-2xl border bg-white p-5 outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/15",
                                    selected ? "border-brand ring-4 ring-brand/10" : "border-line hover:border-line-strong"
                                )}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className={cn("text-[15px] font-semibold", selected ? "text-brand-deep" : "text-ink")}>{plan.name}</span>
                                    {plan.is_popular && <Chip tone="blue">Best value</Chip>}
                                </div>
                                {plan.description && <p className="mt-1 text-[13px] leading-[18px] text-ink-3">{plan.description}</p>}
                                <div className="mt-4 flex items-baseline gap-2">
                                    <span className="text-[28px] font-medium leading-9 tracking-[-0.02em] text-ink">{money(getPrice(plan))}</span>
                                    <span className="text-[13px] text-ink-3">{plan.credits.toLocaleString()} credits</span>
                                </div>
                                <ul className="mt-4 flex-1 space-y-2.5 border-t border-line pt-4">
                                    {(plan.features ?? []).map((feature) => (
                                        <li key={feature} className="flex items-start gap-2.5 text-[13px] leading-[18px] text-ink-2">
                                            <Check className={cn("mt-px h-4 w-4 shrink-0", selected ? "text-brand" : "text-ok")} />
                                            {feature}
                                        </li>
                                    ))}
                                    {(plan.not_included ?? []).map((feature) => (
                                        <li key={feature} className="flex items-start gap-2.5 text-[13px] leading-[18px] text-ink-4">
                                            <span className="mt-[7px] h-1 w-4 shrink-0 rounded-full bg-line-strong" />
                                            {feature}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Checkout */}
            {activePlan && (
                <Card className="grid grid-cols-1 gap-6 p-5 md:grid-cols-[minmax(0,1fr)_320px]">
                    <div className="space-y-3">
                        <CardHead title="Order summary" subtitle={`${activePlan.name} · ${activePlan.credits.toLocaleString()} credits`} />
                        <dl className="space-y-2.5 pt-1 text-sm">
                            <div className="flex items-center justify-between">
                                <dt className="text-ink-3">{activePlan.name} pack</dt>
                                <dd className="font-medium text-ink">{money(getPrice(activePlan))}</dd>
                            </div>
                            <div className="flex items-center justify-between">
                                <dt className="text-ink-3">Processing fee</dt>
                                <dd className="font-medium text-ink">{money(0)}</dd>
                            </div>
                            <div className="flex items-center justify-between border-t border-line pt-3">
                                <dt className="font-medium text-ink">Total</dt>
                                <dd className="text-xl font-semibold text-ink">{money(getPrice(activePlan))}</dd>
                            </div>
                        </dl>
                    </div>
                    <div className="space-y-3.5 rounded-xl bg-soft p-4">
                        <div className="flex items-start gap-2.5 text-[13px] leading-[18px] text-ink-2">
                            <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-ok" />
                            Encrypted checkout via {region === "nigeria" ? "Paystack" : "Stripe/Polar"}. Card details never touch our servers.
                        </div>
                        <div className="flex items-start gap-2.5 text-[13px] leading-[18px] text-ink-2">
                            <Clock className="mt-px h-4 w-4 shrink-0 text-ink-4" />
                            Credits never expire.
                        </div>
                        <Button variant="dark" className="w-full" onClick={handlePayment} loading={isProcessing} disabled={!activePlan}>
                            Pay {money(getPrice(activePlan))}
                        </Button>
                    </div>
                </Card>
            )}

            {/* History */}
            <Card className="overflow-hidden">
                <CardHead
                    className="px-5 pb-3.5 pt-[18px]"
                    title="History"
                    subtitle={activeHistoryTab === "payments" ? "Payments and invoices" : "Where your credits went"}
                    action={
                        <Segmented
                            options={[
                                { value: "payments", label: "Payments" },
                                { value: "usage", label: "AI usage" },
                            ]}
                            value={activeHistoryTab}
                            onChange={setActiveHistoryTab}
                        />
                    }
                />
                {activeHistoryTab === "payments" ? (
                    transactions.length > 0 ? (
                        <PaymentsTable transactions={transactions} />
                    ) : (
                        <EmptyState icon={CreditCard} title="No payments yet" body="Your invoices will show up here after your first top-up." className="border-t border-line py-8" />
                    )
                ) : creditLogs.length > 0 ? (
                    <div className="overflow-x-auto border-t border-line">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-line text-xs font-medium text-ink-4">
                                    <th className="px-5 py-2.5 font-medium">When</th>
                                    <th className="px-5 py-2.5 font-medium">Action</th>
                                    <th className="px-5 py-2.5 text-right font-medium">Credits</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {creditLogs.map((log) => {
                                    const amount = Number(log?.amount ?? 0);
                                    return (
                                        <tr key={log.id}>
                                            <td className="whitespace-nowrap px-5 py-3 text-ink-3">{formatDate(log.created_at, true)}</td>
                                            <td className="px-5 py-3">
                                                <div className="text-ink">{log.description || "Credit change"}</div>
                                                <div className="text-xs capitalize text-ink-4">{log.type}</div>
                                            </td>
                                            <td
                                                className={cn(
                                                    "whitespace-nowrap px-5 py-3 text-right font-mono text-[13px] font-medium",
                                                    amount > 0 ? "text-ok" : amount < 0 ? "text-ink" : "text-ink-4"
                                                )}
                                            >
                                                {amount > 0 ? `+${amount}` : amount < 0 ? amount : "Free"}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <EmptyState icon={Activity} title="No AI usage yet" body="Each time you use an AI tool, it's logged here." className="border-t border-line py-8" />
                )}
            </Card>
        </div>
    );
}

function PaymentsTable({ transactions }: { transactions: any[] }) {
    return (
        <div className="overflow-x-auto border-t border-line">
            <table className="w-full text-left text-sm">
                <thead>
                    <tr className="border-b border-line text-xs font-medium text-ink-4">
                        <th className="px-5 py-2.5 font-medium">Date</th>
                        <th className="px-5 py-2.5 font-medium">Description</th>
                        <th className="px-5 py-2.5 font-medium">Amount</th>
                        <th className="px-5 py-2.5 font-medium">Reference</th>
                        <th className="px-5 py-2.5 text-right font-medium">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-line">
                    {transactions.map((tx) => (
                        <tr key={tx.id}>
                            <td className="whitespace-nowrap px-5 py-3 text-ink-2">{formatDate(tx.created_at)}</td>
                            <td className="px-5 py-3">
                                <div className="text-ink">{tx.plan?.name || "Credits top-up"}</div>
                                {tx.provider && <div className="text-xs capitalize text-ink-4">{tx.provider}</div>}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 font-medium text-ink">
                                {String(tx?.currency ?? "")} {Number(tx?.amount ?? 0).toLocaleString()}
                            </td>
                            <td className="px-5 py-3">
                                {tx?.reference && (
                                    <code className="rounded-md bg-soft px-1.5 py-0.5 font-mono text-xs text-ink-3" title={String(tx.reference)}>
                                        {String(tx.reference).substring(0, 10)}…
                                    </code>
                                )}
                            </td>
                            <td className="px-5 py-3 text-right">
                                <Chip tone={tx.status === "success" ? "green" : tx.status === "pending" ? "amber" : "red"} dot>
                                    <span className="capitalize">{tx.status}</span>
                                </Chip>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
