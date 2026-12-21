"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Clock, HelpCircle, Loader2, Send } from "lucide-react";
import Link from 'next/link';
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { SectionChip } from "@/components/landing/shared";
import { cn } from "@/app/lib/utils";
import api from "@/app/lib/api";
import { toast } from "sonner";

export default function ContactPage() {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        subject: "",
        message: ""
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        const loadingId = toast.loading("Sending your message…");

        try {
            await api.post("/contact", formData);
            toast.success("Message sent. We'll get back to you soon.", { id: loadingId });
            setFormData({ name: "", email: "", subject: "", message: "" });
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to send message. Please try again.", { id: loadingId });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-white">
            <Navbar />

            <main>
                <section className="relative overflow-hidden bg-[#F7F7FA] px-4 pb-20 pt-32 sm:px-6 sm:pt-[160px] lg:pb-[120px]">
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[linear-gradient(to_right,#EBEBF1_1px,transparent_1px),linear-gradient(to_bottom,#EBEBF1_1px,transparent_1px)] bg-[size:64px_64px] bg-[position:center_top] [mask-image:radial-gradient(ellipse_55%_60%_at_50%_30%,#000_30%,transparent_85%)]"
                    />

                    <div className="relative mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:gap-20">
                        <div data-rise-group className="lg:pt-4">
                            <SectionChip>Contact</SectionChip>
                            <h1 className="mt-6 text-[44px] font-medium leading-[48px] tracking-[-0.035em] text-[#0B0B0D] sm:text-[60px] sm:leading-[64px]">
                                Get in touch
                            </h1>
                            <p className="mt-6 max-w-[440px] text-[17px] leading-[27px] text-[#5B5C63] sm:text-lg sm:leading-7">
                                Questions about a feature, billing or your account? Send us a message and we&apos;ll get back to you.
                            </p>

                            <div className="mt-10 space-y-3">
                                <InfoRow icon={Clock} title="We usually reply within a day" body="Replies go to the email you enter in the form." />
                                <InfoRow
                                    icon={HelpCircle}
                                    title="Looking for a quick answer?"
                                    body={
                                        <>
                                            Most questions are covered in the{" "}
                                            <Link href="/#faq" className="font-medium text-brand underline-offset-4 hover:underline">
                                                FAQ
                                            </Link>
                                            .
                                        </>
                                    }
                                />
                            </div>
                        </div>

                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4 }}
                            className="rounded-[28px] border border-line bg-white p-6 sm:p-10"
                        >
                            <form className="space-y-5" onSubmit={handleSubmit}>
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <label htmlFor="contact-name" className={labelClass}>
                                            Name
                                        </label>
                                        <input
                                            id="contact-name"
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            required
                                            autoComplete="name"
                                            placeholder="Your name"
                                            className={fieldClass}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label htmlFor="contact-email" className={labelClass}>
                                            Email
                                        </label>
                                        <input
                                            id="contact-email"
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            required
                                            autoComplete="email"
                                            placeholder="you@example.com"
                                            className={fieldClass}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label htmlFor="contact-subject" className={labelClass}>
                                        Subject <span className="font-normal text-ink-4">(optional)</span>
                                    </label>
                                    <input
                                        id="contact-subject"
                                        type="text"
                                        value={formData.subject}
                                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                        placeholder="e.g. Billing question"
                                        className={fieldClass}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label htmlFor="contact-message" className={labelClass}>
                                        Message
                                    </label>
                                    <textarea
                                        id="contact-message"
                                        rows={6}
                                        value={formData.message}
                                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                        required
                                        placeholder="How can we help?"
                                        className={cn(fieldClass, "h-auto resize-none py-3 leading-[22px]")}
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-brand px-6 text-base font-medium text-white transition-colors hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25 active:scale-[0.98] disabled:opacity-60"
                                >
                                    {isSubmitting ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <Send className="h-[18px] w-[18px]" />}
                                    {isSubmitting ? "Sending…" : "Send message"}
                                </button>
                            </form>
                        </motion.div>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}

const labelClass = "text-[13px] font-medium leading-[18px] text-ink-2";
const fieldClass =
    "h-[46px] w-full rounded-[10px] border border-line bg-white px-3.5 text-sm text-ink placeholder:text-ink-4 outline-none transition-colors hover:border-line-strong focus:border-brand focus:ring-4 focus:ring-brand/10";

function InfoRow({ icon: Icon, title, body }: { icon: React.ComponentType<{ className?: string }>; title: string; body: React.ReactNode }) {
    return (
        <div className="flex max-w-[440px] items-start gap-3.5 rounded-2xl border border-line bg-white p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-brand-50 text-brand">
                <Icon className="h-[18px] w-[18px]" />
            </span>
            <div>
                <div className="text-[15px] font-medium leading-[22px] text-ink">{title}</div>
                <p className="mt-0.5 text-sm leading-5 text-ink-3">{body}</p>
            </div>
        </div>
    );
}
