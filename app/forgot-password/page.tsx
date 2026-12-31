"use client";

import Link from "next/link";
import { useState } from "react";
import api from "@/app/lib/api";
import { errorMessage } from "@/app/lib/errors";
import { Button } from "@/components/dashboard/ui";
import { AuthHeading, AuthResult, AuthShell, Field, FormError, SubmitButton, authLink } from "@/components/auth/AuthShell";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState("");

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            await api.post("/forgot-password", { email: email.trim() });
            setSent(true);
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    };

    return (
        <AuthShell headline={["Right where", "you left it."]} signature="Tolu Adeyemi">
            {sent ? (
                <AuthResult
                    title="Check your inbox"
                    action={
                        <Button size="lg" href="/login" className="h-[54px] w-full rounded-[14px]">
                            Back to log in
                        </Button>
                    }
                >
                    If <span className="text-ink">{email}</span> has an account, a reset link is on its way. It can take a minute, and sometimes lands in spam.
                </AuthResult>
            ) : (
                <>
                    <AuthHeading title="Forgot your password?" subtitle="It happens. Tell us your email and we’ll send a link to set a new one." />
                    <form onSubmit={submit} className="space-y-6">
                        {error && <FormError>{error}</FormError>}
                        <Field label="Email" type="email" required autoFocus autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} />
                        <SubmitButton loading={busy}>Send me the link</SubmitButton>
                    </form>
                    <p className="mt-8 text-base text-ink-3">
                        Remembered it?{" "}
                        <Link href="/login" className={authLink}>
                            Log in
                        </Link>
                    </p>
                </>
            )}
        </AuthShell>
    );
}
