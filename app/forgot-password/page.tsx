"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import { AuthHeading, AuthResult, AuthShell, Field, SubmitButton } from "@/components/auth/AuthShell";
import api from "@/app/lib/api";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isSent, setIsSent] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            await api.post("/forgot-password", { email });
            setIsSent(true);
            toast.success("If we find your email, we'll send a reset link shortly.");
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Something went wrong. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    if (isSent) {
        return (
            <AuthShell mode="signin">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                    <AuthResult
                        icon={MailCheck}
                        title="Check your email"
                        action={
                            <Link
                                href="/login"
                                className="flex h-[46px] w-full items-center justify-center rounded-[10px] border border-line-strong bg-white text-sm font-medium text-ink transition-colors hover:bg-soft"
                            >
                                Back to sign in
                            </Link>
                        }
                    >
                        If there&apos;s an account for <span className="font-medium text-ink">{email}</span>, we&apos;ll send a
                        reset link shortly. Check your inbox and spam folder.
                    </AuthResult>
                </motion.div>
            </AuthShell>
        );
    }

    return (
        <AuthShell mode="signin">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                <Link
                    href="/login"
                    className="mb-8 inline-flex items-center gap-1.5 text-[13px] font-medium leading-[18px] text-ink-3 transition-colors hover:text-ink"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to sign in
                </Link>
                <AuthHeading
                    title="Forgot your password?"
                    subtitle="Enter your email and we'll send you a link to reset it."
                />

                <form onSubmit={handleSubmit} className="space-y-5">
                    <Field
                        label="Email"
                        icon={<Mail className="h-4 w-4" />}
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={setEmail}
                        autoComplete="email"
                        required
                    />
                    <SubmitButton loading={isLoading} loadingLabel="Sending link…">
                        Send reset link
                    </SubmitButton>
                </form>
            </motion.div>
        </AuthShell>
    );
}
