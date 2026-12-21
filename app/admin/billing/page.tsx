"use client";

import { useEffect, useState } from "react";     
import type { ReactNode } from "react";
import api from "@/app/lib/api";
import {
    CreditCard,
    Plus,
    PenLine,
    Trash2,
    Check,
    X,
    Star,
    MousePointerClick,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/app/lib/utils";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Button, Card, CardHead, Chip, EmptyState, PageHead, inputClass } from "@/components/dashboard/ui";

interface Plan {
    id: string;
    name: string;
    description: string;
    price_usd: number;
    price_ngn: number;
    features: string[];
    is_popular: boolean;
    is_active: boolean;
    btn_text: string;
    credits: number;
    polar_product_id?: string;
    paystack_plan_id?: string;
}

function Switch({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label?: string; id?: string }) {
    return (
        <button
            id={id}
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            onClick={() => onChange(!checked)}
            className={cn(
                "relative h-6 w-10 shrink-0 rounded-full outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/20",
                checked ? "bg-brand" : "bg-line-strong"
            )}
        >
            <span
                className={cn(
                    "absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white transition-[left]",
                    checked ? "left-[19px]" : "left-[3px]"
                )}
            />
        </button>
    );
}

function Field({ label, htmlFor, children }: { label: ReactNode; htmlFor: string; children: ReactNode }) {
    return (
        <div className="min-w-0 space-y-1.5">
            <label htmlFor={htmlFor} className="block text-[13px] font-medium leading-[18px] text-ink-2">
                {label}
            </label>
            {children}
        </div>
    );
}

function PlansSkeleton() {
    return (
        <div className="space-y-6">
            <div className="space-y-2 pt-3">
                <div className="h-9 w-40 animate-pulse rounded-lg bg-white" />
                <div className="h-4 w-64 animate-pulse rounded bg-white" />
            </div>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
                <div className="space-y-4">
                    {[0, 1, 2].map((i) => (
                        <div key={i} className="h-[220px] animate-pulse rounded-2xl bg-white" />
                    ))}
                </div>
                <div className="hidden h-[260px] animate-pulse rounded-2xl bg-white xl:block" />
            </div>
        </div>
    );
}

const textareaClass =
    "w-full resize-none rounded-[10px] border border-line bg-white px-3.5 py-2.5 text-sm leading-[21px] text-ink placeholder:text-ink-4 outline-none transition-colors focus:border-brand focus:ring-4 focus:ring-brand/10";

export default function AdminBilling() {
    const [plans, setPlans] = useState<Plan[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeletingPlan, setIsDeletingPlan] = useState(false);
    const [confirmModal, setConfirmModal] = useState<{ title: string; description: string; confirmLabel?: string; onConfirm: () => void } | null>(null);

    const fetchPlans = async () => {
        setLoading(true);
        try {
            const response = await api.get("/admin/plans");
            const list = Array.isArray(response.data)
                ? response.data
                : Array.isArray(response.data?.data) ? response.data.data : [];
            setPlans(list);
        } catch (err) {
            console.error("Failed to fetch plans", err);
            toast.error("Error loading plans");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPlans();
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingPlan) return;
        setIsSaving(true);
        try {
            if (editingPlan.id) {
                await api.put(`/admin/plans/${editingPlan.id}`, editingPlan);
                toast.success("Plan updated successfully");
            } else {
                await api.post("/admin/plans", editingPlan);
                toast.success("Plan created successfully");
            }
            fetchPlans();
            setEditingPlan(null);
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to save plan");
        } finally {
            setIsSaving(false);
        }
    };

    const doDeletePlan = async (id: string) => {
        setConfirmModal(null);
        setIsDeletingPlan(true);
        try {
            await api.delete(`/admin/plans/${id}`);
            toast.success("Plan deleted");
            fetchPlans();
        } catch (err) {
            toast.error("Failed to delete plan");
        } finally {
            setIsDeletingPlan(false);
        }
    };

    const handleDelete = (id: string) => {
        setConfirmModal({
            title: "Delete plan",
            description: "Are you sure you want to delete this plan? This can't be undone.",
            confirmLabel: "Delete plan",
            onConfirm: () => doDeletePlan(id),
        });
    };

    const toggleStatus = async (plan: Plan) => {
        try {
            await api.put(`/admin/plans/${plan.id}`, { is_active: !plan.is_active });
            setPlans(plans.map(p => p.id === plan.id ? { ...p, is_active: !p.is_active } : p));
            toast.success(`Plan ${!plan.is_active ? 'activated' : 'deactivated'}`);
        } catch (err) {
            toast.error("Failed to update status");
        }
    };

    const newPlan = () =>
        setEditingPlan({
            id: "",
            name: "",
            description: "",
            price_usd: 0,
            price_ngn: 0,
            features: [],
            is_popular: false,
            is_active: true,
            btn_text: "Buy Credits",
            credits: 0,
            polar_product_id: "",
            paystack_plan_id: ""
        });

    if (loading) return <PlansSkeleton />;

    return (
        <>
        <div className="space-y-6 pb-16">
            <PageHead
                title="Plans"
                subtitle="Prices, credits and features for each credit pack."
                actions={
                    <Button variant="primary" icon={Plus} onClick={newPlan}>
                        New plan
                    </Button>
                }
            />

            <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
                {/* Plan cards */}
                <div className="space-y-4">
                    {plans.length === 0 && (
                        <Card>
                            <EmptyState
                                icon={CreditCard}
                                title="No plans yet"
                                body="Create a plan so people can buy credits."
                                action={
                                    <Button variant="primary" size="sm" icon={Plus} onClick={newPlan}>
                                        New plan
                                    </Button>
                                }
                            />
                        </Card>
                    )}
                    {plans.map((plan) => {
                        const editing = editingPlan?.id === plan.id;
                        return (
                            <motion.div key={plan.id} layout>
                                <Card className={cn("p-5 transition-colors", editing && "border-brand ring-4 ring-brand/10")}>
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className={cn("text-base font-semibold leading-[22px] tracking-[-0.01em]", plan.is_active ? "text-ink" : "text-ink-3")}>
                                                    {plan.name}
                                                </h3>
                                                {plan.is_popular && (
                                                    <Chip tone="blue" icon={Star}>
                                                        Popular
                                                    </Chip>
                                                )}
                                                {!plan.is_active && (
                                                    <Chip tone="gray" dot>
                                                        Inactive
                                                    </Chip>
                                                )}
                                            </div>
                                            {plan.description && <p className="text-[13px] leading-[18px] text-ink-3">{plan.description}</p>}
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <span className="hidden text-[13px] text-ink-3 sm:inline">Active</span>
                                            <Switch
                                                checked={plan.is_active}
                                                onChange={() => toggleStatus(plan)}
                                                label={`${plan.name} is active`}
                                            />
                                        </div>
                                    </div>

                                    <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-line">
                                        {[
                                            { label: "USD", value: `$${plan.price_usd}` },
                                            { label: "NGN", value: `₦${Number(plan.price_ngn).toLocaleString()}` },
                                            { label: "Credits", value: Number(plan.credits).toLocaleString() },
                                        ].map((s) => (
                                            <div key={s.label} className="min-w-0 bg-soft px-3 py-3 sm:px-4">
                                                <div className="text-xs leading-4 text-ink-4">{s.label}</div>
                                                <div className="mt-1 truncate text-lg font-medium leading-7 tracking-[-0.01em] text-ink sm:text-xl" title={s.value}>{s.value}</div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                                        <ul className="min-w-0 space-y-1.5">
                                            {(plan.features ?? []).slice(0, 3).map((f, i) => (
                                                <li key={i} className="flex items-start gap-2 text-[13px] leading-[18px] text-ink-2">
                                                    <Check className="mt-px h-4 w-4 shrink-0 text-ok" />
                                                    <span className="min-w-0">{f}</span>
                                                </li>
                                            ))}
                                            {(plan.features?.length ?? 0) > 3 && (
                                                <li className="pl-6 text-xs leading-4 text-ink-4">+{(plan.features?.length ?? 0) - 3} more</li>
                                            )}
                                        </ul>

                                        <div className="flex shrink-0 items-center gap-1.5">
                                            <Button size="sm" variant="secondary" icon={PenLine} onClick={() => setEditingPlan(plan)}>
                                                Edit
                                            </Button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(plan.id)}
                                                aria-label={`Delete ${plan.name}`}
                                                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-4 outline-none transition-colors hover:bg-danger-bg hover:text-danger focus-visible:ring-4 focus-visible:ring-brand/15"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                </Card>
                            </motion.div>
                        );
                    })}
                </div>

                {/* Editor */}
                <div className={cn("xl:sticky xl:top-6", editingPlan && "order-first xl:order-none")}>
                    <AnimatePresence mode="wait">
                        {editingPlan ? (
                            <motion.div
                                key="editor"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 8 }}
                            >
                                <Card className="p-5">
                                    <CardHead
                                        title={editingPlan.id ? "Edit plan" : "New plan"}
                                        subtitle={editingPlan.id ? editingPlan.name : "Set the price, credits and features."}
                                        action={
                                            <button
                                                type="button"
                                                onClick={() => setEditingPlan(null)}
                                                aria-label="Close editor"
                                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-3 outline-none hover:bg-soft hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/15"
                                            >
                                                <X className="h-4 w-4" />
                                            </button>
                                        }
                                    />

                                    <form onSubmit={handleSave} className="mt-5 space-y-4">
                                        <div className="grid grid-cols-2 gap-3">
                                            <Field label="Plan name" htmlFor="plan-name">
                                                <input
                                                    id="plan-name"
                                                    required
                                                    value={editingPlan.name}
                                                    onChange={e => setEditingPlan({ ...editingPlan, name: e.target.value })}
                                                    className={inputClass}
                                                    placeholder="e.g. Pro Track"
                                                />
                                            </Field>
                                            <Field label="Button text" htmlFor="plan-btn">
                                                <input
                                                    id="plan-btn"
                                                    required
                                                    value={editingPlan.btn_text}
                                                    onChange={e => setEditingPlan({ ...editingPlan, btn_text: e.target.value })}
                                                    className={inputClass}
                                                    placeholder="e.g. Go Pro"
                                                />
                                            </Field>
                                        </div>

                                        <Field label="Description" htmlFor="plan-description">
                                            <textarea
                                                id="plan-description"
                                                required
                                                rows={3}
                                                value={editingPlan.description}
                                                onChange={e => setEditingPlan({ ...editingPlan, description: e.target.value })}
                                                className={textareaClass}
                                                placeholder="Short value prop…"
                                            />
                                        </Field>

                                        <Field label="AI credits" htmlFor="plan-credits">
                                            <input
                                                id="plan-credits"
                                                type="number"
                                                required
                                                value={editingPlan.credits}
                                                onChange={e => setEditingPlan({ ...editingPlan, credits: Number(e.target.value) })}
                                                className={cn(inputClass, "font-mono")}
                                                placeholder="e.g. 50"
                                            />
                                        </Field>

                                        <div className="grid grid-cols-2 gap-3">
                                            <Field label="Price (USD)" htmlFor="plan-usd">
                                                <div className="relative">
                                                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-4">$</span>
                                                    <input
                                                        id="plan-usd"
                                                        type="number"
                                                        required
                                                        value={editingPlan.price_usd}
                                                        onChange={e => setEditingPlan({ ...editingPlan, price_usd: Number(e.target.value) })}
                                                        className={cn(inputClass, "pl-7 font-mono")}
                                                    />
                                                </div>
                                            </Field>
                                            <Field label="Price (NGN)" htmlFor="plan-ngn">
                                                <div className="relative">
                                                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-4">₦</span>
                                                    <input
                                                        id="plan-ngn"
                                                        type="number"
                                                        required
                                                        value={editingPlan.price_ngn}
                                                        onChange={e => setEditingPlan({ ...editingPlan, price_ngn: Number(e.target.value) })}
                                                        className={cn(inputClass, "pl-7 font-mono")}
                                                    />
                                                </div>
                                            </Field>
                                        </div>

                                        <Field label="Features (one per line)" htmlFor="plan-features">
                                            <textarea
                                                id="plan-features"
                                                required
                                                rows={5}
                                                value={(editingPlan.features ?? []).join('\n')}
                                                onChange={e => setEditingPlan({ ...editingPlan, features: e.target.value.split('\n') })}
                                                className={textareaClass}
                                                placeholder={"Unlimited tracking\nAI optimisation\nInterview practice"}
                                            />
                                        </Field>

                                        <div className="flex items-center justify-between gap-4 rounded-xl bg-soft px-4 py-3">
                                            <label htmlFor="plan-popular" className="min-w-0 cursor-pointer">
                                                <span className="block text-sm font-medium leading-5 text-ink">Mark as popular</span>
                                                <span className="block text-xs leading-4 text-ink-3">Highlights this plan on the billing page.</span>
                                            </label>
                                            <Switch
                                                id="plan-popular"
                                                checked={editingPlan.is_popular}
                                                onChange={(v) => setEditingPlan({ ...editingPlan, is_popular: v })}
                                            />
                                        </div>

                                        <Button type="submit" variant="primary" className="w-full" loading={isSaving} icon={Check}>
                                            {editingPlan.id ? "Save changes" : "Create plan"}
                                        </Button>
                                    </form>
                                </Card>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="placeholder"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="hidden rounded-2xl border border-dashed border-line-strong xl:block"
                            >
                                <EmptyState
                                    icon={MousePointerClick}
                                    title="Select a plan to edit"
                                    body="Or create a new plan with the button above."
                                    className="py-14"
                                />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
        <ConfirmModal
            isOpen={!!confirmModal}
            onClose={() => setConfirmModal(null)}
            onConfirm={() => confirmModal?.onConfirm()}
            title={confirmModal?.title ?? ""}
            description={confirmModal?.description ?? ""}
            confirmLabel={confirmModal?.confirmLabel}
            isLoading={isDeletingPlan}
        />
        </>
    );
}
