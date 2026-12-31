"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import api from "@/app/lib/api";
import { errorMessage } from "@/app/lib/errors";
import { Button } from "@/components/dashboard/ui";
import { AuthHeading, AuthResult, AuthShell, FormError, PasswordField, SubmitButton } from "@/components/auth/AuthShell";

const wide = "h-[54px] w-full rounded-[14px]";

function ResetForm() {
    const params = useSearchParams();
    const token = params.get("token");
    const email = params.get("email");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");

    if (!token || !email) {
        return (
            <>
                <AuthHeading title="That link has a piece missing" subtitle="Open it straight from the email, or ask for a fresh one." />
                <Button variant="primary" size="lg" href="/forgot-password" className={wide}>
                    Send me a new link
                </Button>
            </>
        );
    }

    if (done) {
        return (
            <AuthResult
                title="New password set"
                action={
                    <Button variant="primary" size="lg" href="/login" className={wide}>
                        Log in
                    </Button>
                }
            >
                You’ve been logged out everywhere else, to be safe.
            </AuthResult>
        );
    }

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            await api.post("/reset-password", { token, email, password, password_confirmation: password });
            setDone(true);
        } catch (err) {
            setError(errorMessage(err, "That link has expired. Ask for a new one."));
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <AuthHeading title="Set a new password" subtitle={`For ${email}`} />
            <form onSubmit={submit} className="space-y-6">
                {error && <FormError>{error}</FormError>}
                <PasswordField label="New password" value={password} onChange={setPassword} autoFocus autoComplete="new-password" minLength={8} hint="At least 8 characters. Press the eye to check it." />
                <SubmitButton loading={busy}>Save it</SubmitButton>
            </form>
        </>
    );
}

export default function ResetPasswordPage() {
    return (
        <AuthShell headline={["Right where", "you left it."]} signature="Tolu Adeyemi">
            <Suspense>
                <ResetForm />
            </Suspense>
        </AuthShell>
    );
}
