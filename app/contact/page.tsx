"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import api from "@/app/lib/api";
import { errorMessage } from "@/app/lib/errors";
import { cn } from "@/app/lib/utils";
import { Field, FormError, SubmitButton, authLink } from "@/components/auth/AuthShell";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { wrap } from "@/components/landing/wrap";
import { textareaClass } from "@/components/dashboard/ui";

const EMPTY = { name: "", email: "", subject: "", message: "" };

export default function ContactPage() {
    const [form, setForm] = useState(EMPTY);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [sentTo, setSentTo] = useState<string | null>(null);
    const set = (key: keyof typeof EMPTY) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            await api.post("/contact", form);
            setSentTo(form.email);
            setForm(EMPTY);
        } catch (err) {
            setError(errorMessage(err, "That didn’t send. Try again."));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="min-h-screen bg-white">
            <Navbar />
            <main className={cn(wrap, "grid gap-14 pb-24 pt-[128px] lg:grid-cols-[minmax(0,1fr)_minmax(0,540px)] lg:gap-20 lg:pb-32 lg:pt-[168px]")}>
                <div data-rise-group>
                    <h1 className="font-display text-[46px] font-medium leading-[50px] tracking-[-0.045em] text-ink sm:text-[72px] sm:leading-[75px]">
                        Say hello.
                    </h1>
                    <p className="mt-6 max-w-[430px] text-[18px] leading-[28px] text-ink-3 lg:text-[20px] lg:leading-[31px]">Stuck on something, found a bug or got an idea? Write to us and a person will write back, usually within a day.</p>
                    <p className="mt-6 text-[17px] text-ink-3">
                        In a hurry? Try the{" "}
                        <Link href="/#faq" className={authLink}>
                            common questions
                        </Link>
                        .
                    </p>
                </div>
                <div data-rise className="rounded-[28px] bg-soft p-6 sm:p-10">
                    {sentTo ? (
                        <div role="status" className="flex min-h-[420px] flex-col items-start justify-center">
                            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ok-bg text-ok">
                                <Check className="h-7 w-7" strokeWidth={2.4} />
                            </span>
                            <h2 className="mt-6 font-display text-[34px] font-medium leading-10 tracking-[-0.035em] text-ink">Got it, thank you.</h2>
                            <p className="mt-2 text-[17px] leading-[27px] text-ink-3">We’ll reply to {sentTo}.</p>
                            <button onClick={() => setSentTo(null)} className={cn(authLink, "mt-6 text-[17px]")}>
                                Send another message
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={submit} className="space-y-6">
                            {error && <FormError>{error}</FormError>}
                            <div className="grid gap-6 sm:grid-cols-2">
                                <Field label="Name" required autoComplete="name" value={form.name} onChange={set("name")} />
                                <Field label="Email" type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
                            </div>
                            <Field label="What’s it about?" value={form.subject} onChange={set("subject")} placeholder="Optional" />
                            <label className="block space-y-2">
                                <span className="block text-base font-medium text-ink">Your message</span>
                                <textarea rows={6} required value={form.message} onChange={(e) => set("message")(e.target.value)} className={cn(textareaClass, "resize-y rounded-[14px] text-base leading-[26px]")} />
                            </label>
                            <SubmitButton loading={busy}>Send it</SubmitButton>
                        </form>
                    )}
                </div>
            </main>
            <Footer />
        </div>
    );
}
