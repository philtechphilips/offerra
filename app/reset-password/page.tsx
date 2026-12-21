"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { AuthHeading, AuthResult, AuthShell, PasswordField, SubmitButton } from "@/components/auth/AuthShell";
import api from "@/app/lib/api";
import { toast } from "sonner";

function ResetPasswordForm() {
    const [password, setPassword] = useState("");
    const [passwordConfirmation, setPasswordConfirmation] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const router = useRouter();
    const searchParams = useSearchParams();

    const token = searchParams.get("token");
    const email = searchParams.get("email");

    useEffect(() => {
        if (!token || !email) {
            toast.error("Invalid reset link. Redirecting back to forgot password page.");
            router.push("/forgot-password");
        }
    }, [token, email, router]);

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password !== passwordConfirmation) {
            toast.error("Passwords do not match.");
            return;
        }

        setIsLoading(true);

        try {
            await api.post("/reset-password", {
                token,
                email,
                password,
                password_confirmation: passwordConfirmation
            });

            setIsSuccess(true);
            toast.success("Password reset successfully! Redirecting to login...");
            setTimeout(() => {
                router.push("/login");
            }, 3000);
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Password reset failed. Please try a new reset link.");
        } finally {
            setIsLoading(false);
        }
    };

    if (isSuccess) {
        return (
            <AuthShell mode="signin">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                    <AuthResult
                        icon={CheckCircle2}
                        title="Password updated"
                        action={
                            <Link
                                href="/login"
                                className="flex h-[46px] w-full items-center justify-center rounded-[10px] bg-brand text-sm font-medium text-white transition-colors hover:bg-brand-deep"
                            >
                                Go to sign in
                            </Link>
                        }
                    >
                        Your password has been reset. We&apos;ll take you to sign in in a moment.
                    </AuthResult>
                </motion.div>
            </AuthShell>
        );
    }

    return (
        <AuthShell mode="signin">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                <AuthHeading title="Set a new password" subtitle="Choose a new password for your account." />

                <form onSubmit={handleReset} className="space-y-5">
                    <PasswordField
                        label="New password"
                        value={password}
                        onChange={setPassword}
                        show={showPassword}
                        onToggle={() => setShowPassword(!showPassword)}
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                        minLength={8}
                    />
                    <PasswordField
                        label="Confirm new password"
                        value={passwordConfirmation}
                        onChange={setPasswordConfirmation}
                        show={showConfirmPassword}
                        onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
                        autoComplete="new-password"
                        placeholder="Type it again"
                        minLength={8}
                    />
                    <SubmitButton loading={isLoading} loadingLabel="Updating password…">
                        Reset password
                    </SubmitButton>
                </form>
            </motion.div>
        </AuthShell>
    );
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-white" />}>
            <ResetPasswordForm />
        </Suspense>
    );
}
