"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { errorMessage } from "@/app/lib/errors";
import { cn } from "@/app/lib/utils";
import { useAuthStore } from "@/app/store/authStore";
import { Button, Chip, FormField, PageHead, inputClass } from "@/components/dashboard/ui";

const TONES = [
    { value: "Professional", label: "Professional", hint: "Clear, warm and safe for any role.", sample: "I led the move to nightly reconciliation, and finance now starts each day with matched records." },
    { value: "Aggressive", label: "Bold", hint: "Confident and direct about what you bring.", sample: "I replaced a broken spreadsheet process. Records now match before finance logs in." },
    { value: "Creative", label: "Relaxed", hint: "More personality. Good for start-ups.", sample: "Nobody likes matching payments by hand, so I built something that does it overnight." },
    { value: "Concise", label: "To the point", hint: "Few words, outcomes first.", sample: "Automated reconciliation. Finance starts each day with matched records." },
];

export default function SettingsPage() {
    const { user, setUser } = useAuthStore();
    const [name, setName] = useState("");
    const [headline, setHeadline] = useState("");
    const [saving, setSaving] = useState(false);
    const typing = useRef(false);

    useEffect(() => {
        // A background refresh of the account must not overwrite what someone is typing.
        if (!user || typing.current) return;
        setName(user.name);
        setHeadline(user.professional_headline ?? "");
    }, [user]);

    const tone = user?.ai_tone || "Professional";
    const reminders = user?.notifications_enabled ?? true;
    const changed = Boolean(user) && (name !== user!.name || headline !== (user!.professional_headline ?? ""));

    const put = async (change: Record<string, unknown>, done: string) => {
        if (!user) return;
        const before = user;
        const next = { name: user.name, professional_headline: user.professional_headline ?? "", ai_tone: tone, notifications_enabled: reminders, ...change };
        setUser({ ...user, ...next });
        try {
            const res = await api.put("/user/settings", next);
            const saved = res.data?.user ?? res.data;
            if (saved?.email) setUser(saved);
            toast.success(done);
        } catch (err) {
            setUser(before);
            toast.error(errorMessage(err, "That didn’t save. Try again."));
        }
    };

    return (
        <div className="space-y-10">
            <PageHead title="Settings" />

            <Section title="You" body="The name and headline used on your letters and public page.">
                <form
                    className="space-y-5"
                    onSubmit={async (e) => {
                        e.preventDefault();
                        setSaving(true);
                        await put({ name: name.trim(), professional_headline: headline.trim() }, "Saved.");
                        typing.current = false;
                        setSaving(false);
                    }}
                >
                    <div className="grid gap-5 sm:grid-cols-2 min-[106rem]:grid-cols-3">
                        <FormField label="Full name">
                            <input required value={name} onChange={(e) => {
                                typing.current = true;
                                setName(e.target.value);
                            }} autoComplete="name" className={inputClass} />
                        </FormField>
                        <FormField label="Headline">
                            <input value={headline} onChange={(e) => {
                                typing.current = true;
                                setHeadline(e.target.value);
                            }} placeholder="Senior software engineer" className={inputClass} />
                        </FormField>
                        <FormField label="Email" hint="This is how you log in. Write to support if you need it changed." className="sm:col-span-2 min-[106rem]:col-span-1">
                            <input type="email" value={user?.email ?? ""} disabled className={inputClass} />
                        </FormField>
                    </div>
                    <Button type="submit" variant="primary" loading={saving} disabled={!changed || !name.trim()}>
                        Save
                    </Button>
                </form>
            </Section>

            <Section title="How Offerra writes" body="Used for your letters, proposals and tailored lines unless you pick something else at the time.">
                <div role="radiogroup" aria-label="How Offerra writes" className="grid gap-3 sm:grid-cols-2 min-[106rem]:grid-cols-4">
                    {TONES.map((t) => {
                        const on = t.value === tone;
                        return (
                            <button
                                key={t.value}
                                role="radio"
                                aria-checked={on}
                                onClick={() => !on && put({ ai_tone: t.value }, `Offerra will write that way from now on.`)}
                                className={cn("flex flex-col rounded-[18px] border p-5 text-left outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/15", on ? "border-brand bg-brand-50" : "border-line-strong hover:border-brand-300")}
                            >
                                <span className="flex items-center justify-between text-[17px] font-medium text-ink">
                                    {t.label}
                                    {on && <Check className="h-5 w-5 text-brand" />}
                                </span>
                                <span className="mt-0.5 block text-[15px] leading-[22px] text-ink-3">{t.hint}</span>
                                <span className="mt-3.5 block text-base leading-[25px] text-ink-2">“{t.sample}”</span>
                            </button>
                        );
                    })}
                </div>
            </Section>

            <Section title="Reminders" body="For the dates you set on your jobs.">
                <label className="flex cursor-pointer items-center justify-between gap-6">
                    <span>
                        <span className="block text-base font-medium text-ink">Remind me about follow-ups and interviews</span>
                        <span className="block text-[15px] leading-[22px] text-ink-3">You’ll see it in Offerra on the day.</span>
                    </span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={reminders}
                        aria-label="Reminders"
                        onClick={() => put({ notifications_enabled: !reminders }, reminders ? "Reminders are off." : "Reminders are on.")}
                        className={cn("relative h-8 w-14 shrink-0 rounded-full outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/25", reminders ? "bg-brand" : "bg-line-strong")}
                    >
                        <span className={cn("absolute left-1 top-1 h-6 w-6 rounded-full bg-white transition-transform", reminders && "translate-x-6")} />
                    </button>
                </label>
            </Section>

            <Section title="Gmail" body="Not switched on yet.">
                <div className="flex items-start justify-between gap-6">
                    <p className="max-w-[640px] text-base leading-[25px] text-ink-2">Soon Offerra will be able to spot replies and interview invites in your inbox and move the job for you. We’re still making sure it gets them right.</p>
                    <Chip tone="amber" size="md">
                        Coming soon
                    </Chip>
                </div>
            </Section>
        </div>
    );
}

function Section({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
    return (
        <section className="grid gap-6 border-t border-line pt-9 lg:grid-cols-[minmax(260px,22%)_minmax(0,1fr)] lg:gap-14">
            <div>
                <h2 className="font-display text-[21px] font-medium leading-7 tracking-[-0.02em] text-ink">{title}</h2>
                <p className="mt-1 text-[15px] leading-[23px] text-ink-3">{body}</p>
            </div>
            <div className="min-w-0">{children}</div>
        </section>
    );
}
