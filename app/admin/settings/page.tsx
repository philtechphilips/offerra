"use client";

import { useEffect, useState } from "react";
import api from "@/app/lib/api";
import { Save, Zap, Info, SlidersHorizontal } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { toast } from "sonner";
import { Button, Card, CardHead, Chip, EmptyState, PageHead, inputClass } from "@/components/dashboard/ui";

interface Setting {
    id: string;
    key: string;
    value: string;
    display_name: string;
    group: string;
    type: string;
}

/** Matches how the backend reads boolean settings (PHP FILTER_VALIDATE_BOOLEAN). */
function isOn(value?: string) {
    return ["1", "true", "on", "yes"].includes(String(value ?? "").trim().toLowerCase());
}

function Switch({ checked, onChange, id, describedBy }: { checked: boolean; onChange: (v: boolean) => void; id: string; describedBy?: string }) {
    return (
        <button
            id={id}
            type="button"
            role="switch"
            aria-checked={checked}
            aria-describedby={describedBy}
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

function SettingsSkeleton() {
    return (
        <div className="space-y-6">
            <div className="space-y-2 pt-3">
                <div className="h-9 w-40 animate-pulse rounded-lg bg-white" />
                <div className="h-4 w-64 animate-pulse rounded bg-white" />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="h-[420px] animate-pulse rounded-2xl bg-white" />
                <div className="h-[260px] animate-pulse rounded-2xl bg-white" />
            </div>
        </div>
    );
}

export default function AdminSettings() {
    const [settings, setSettings] = useState<Setting[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [editedSettings, setEditedSettings] = useState<Record<string, string>>({});

    const fetchSettings = async () => {
        setLoading(true);
        try {
            const response = await api.get("/admin/settings");
            const list: Setting[] = Array.isArray(response.data)
                ? response.data
                : Array.isArray(response.data?.data) ? response.data.data : [];
            setSettings(list);
            const initialMap: Record<string, string> = {};
            list.forEach((s: Setting) => {
                if (s?.key != null) initialMap[s.key] = s?.value ?? '';
            });
            setEditedSettings(initialMap);
        } catch (err) {
            console.error("Failed to fetch settings", err);
            toast.error("Error loading system settings");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    const handleChange = (key: string, value: string) => {
        setEditedSettings(prev => ({
            ...prev,
            [key]: value
        }));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const payload = Object.entries(editedSettings).map(([key, value]) => ({
                key,
                value
            }));

            await api.put("/admin/settings", { settings: payload });
            toast.success("System configurations updated successfully");
            fetchSettings();
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to save settings");
        } finally {
            setIsSaving(false);
        }
    };

    const creditSettings = settings.filter(s => s.group === 'credits');
    const generalSettings = settings.filter(s => s.group !== 'credits');
    const isDirty = settings.some(s => s?.key != null && (editedSettings[s.key] ?? '') !== (s.value ?? ''));

    if (loading) return <SettingsSkeleton />;

    return (
        <div className="space-y-6 pb-16">
            <PageHead
                title="Settings"
                subtitle="Feature costs and platform switches. Changes apply once you save."
                actions={
                    <>
                        {isDirty && (
                            <Chip tone="amber" dot size="md">
                                Unsaved changes
                            </Chip>
                        )}
                        <Button variant="primary" icon={Save} onClick={handleSave} loading={isSaving}>
                            Save changes
                        </Button>
                    </>
                }
            />

            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="space-y-4">
                    {/* Credit costs */}
                    <Card className="p-5">
                        <CardHead title="Feature costs" subtitle="Credits taken from a user's balance each time they use a feature." />

                        {creditSettings.length === 0 ? (
                            <EmptyState icon={Zap} title="No credit settings found" className="py-8" />
                        ) : (
                            <ul className="mt-4 divide-y divide-line border-t border-line">
                                {creditSettings.map((setting) => {
                                    const inputId = `setting-${setting.key}`;
                                    return (
                                        <li key={setting.id} className="flex flex-col gap-3 py-3.5 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                                            <label htmlFor={inputId} className="min-w-0">
                                                <span className="block text-sm font-medium leading-5 text-ink">{setting.display_name}</span>
                                                <span className="block font-mono text-xs leading-4 text-ink-4">{setting.key}</span>
                                            </label>
                                            <div className="relative w-full shrink-0 sm:w-[180px]">
                                                <input
                                                    id={inputId}
                                                    type="number"
                                                    value={editedSettings[setting.key] || ''}
                                                    onChange={(e) => handleChange(setting.key, e.target.value)}
                                                    className={cn(inputClass, "pr-[72px] font-mono")}
                                                />
                                                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[13px] text-ink-4">credits</span>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </Card>

                    {generalSettings.length > 0 && (
                        <Card className="p-5">
                            <CardHead title="Platform" subtitle="Switches and values that apply to everyone." />

                            <ul className="mt-4 divide-y divide-line border-t border-line">
                                {generalSettings.map((setting) => {
                                    const inputId = `setting-${setting.key}`;
                                    if (setting.type === "boolean") {
                                        const on = isOn(editedSettings[setting.key] || '0');
                                        return (
                                            <li key={setting.id} className="flex items-center justify-between gap-4 py-3.5 last:pb-0">
                                                <label htmlFor={inputId} className="min-w-0 cursor-pointer">
                                                    <span className="block text-sm font-medium leading-5 text-ink">{setting.display_name}</span>
                                                    <span id={`${inputId}-hint`} className="block font-mono text-xs leading-4 text-ink-4">
                                                        {setting.key}
                                                    </span>
                                                </label>
                                                <div className="flex shrink-0 items-center gap-2.5">
                                                    <span className={cn("text-[13px] font-medium", on ? "text-brand" : "text-ink-4")}>
                                                        {on ? "Enabled" : "Disabled"}
                                                    </span>
                                                    <Switch
                                                        id={inputId}
                                                        describedBy={`${inputId}-hint`}
                                                        checked={on}
                                                        onChange={(v) => handleChange(setting.key, v ? "1" : "0")}
                                                    />
                                                </div>
                                            </li>
                                        );
                                    }
                                    return (
                                        <li key={setting.id} className="space-y-1.5 py-3.5 last:pb-0">
                                            <label htmlFor={inputId} className="block">
                                                <span className="block text-sm font-medium leading-5 text-ink">{setting.display_name}</span>
                                                <span className="block font-mono text-xs leading-4 text-ink-4">{setting.key}</span>
                                            </label>
                                            <input
                                                id={inputId}
                                                type="text"
                                                value={editedSettings[setting.key] || ''}
                                                onChange={(e) => handleChange(setting.key, e.target.value)}
                                                className={inputClass}
                                            />
                                        </li>
                                    );
                                })}
                            </ul>
                        </Card>
                    )}
                </div>

                {/* Notes */}
                <div className="space-y-4">
                    <div className="space-y-2.5 rounded-2xl bg-night p-5 text-white">
                        <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-white/10">
                            <Zap className="h-[18px] w-[18px]" />
                        </span>
                        <h3 className="pt-1 text-base font-semibold leading-[22px]">How credit costs work</h3>
                        <p className="text-[13px] leading-5 text-white/70">
                            Each value is how many credits come off a user&apos;s balance when they run that AI feature.
                        </p>
                        <p className="text-[13px] leading-5 text-white/70">
                            Too low and it hurts margins; too high and people stop using it.
                        </p>
                    </div>

                    <Card className="space-y-2.5 p-5">
                        <div className="flex items-center gap-2 text-sm font-semibold leading-5 text-ink">
                            <Info className="h-4 w-4 text-brand" />
                            Pricing guide
                        </div>
                        <p className="text-[13px] leading-5 text-ink-3">
                            1 credit is roughly <span className="font-medium text-ink">$0.20–$0.50</span>, depending on the pack bought.
                        </p>
                        <p className="text-[13px] leading-5 text-ink-3">
                            So a CV optimisation at <span className="font-medium text-ink">5 credits</span> costs the user about{" "}
                            <span className="font-medium text-ink">$1.00–$2.50</span>.
                        </p>
                    </Card>

                    {settings.some(s => s.key === "billing_enabled") && (
                        <div className="flex items-start gap-2.5 rounded-xl bg-soft p-4 text-[13px] leading-[18px] text-ink-2">
                            <SlidersHorizontal className="mt-px h-4 w-4 shrink-0 text-ink-4" />
                            With billing checkout on, the user billing page shows credit packs and payment instead of the free beta.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
