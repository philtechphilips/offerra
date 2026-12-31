"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/app/lib/api";
import { errorMessage } from "@/app/lib/errors";
import { useAuthStore } from "@/app/store/authStore";
import { AuthHeading, AuthShell, Field, FormError, PasswordField, SubmitButton, authLink } from "@/components/auth/AuthShell";

export default function SignupPage() {
    const router = useRouter();
    const { setAuth, isLoggedIn, token, _hasHydrated } = useAuthStore();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (_hasHydrated && isLoggedIn && token) router.replace("/dashboard");
    }, [_hasHydrated, isLoggedIn, token, router]);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            const { data } = await api.post("/register", { name: name.trim(), email: email.trim(), password, password_confirmation: password });
            setAuth(data.user, data.access_token);
        } catch (err) {
            setError(errorMessage(err, "Your account wasn’t created. Try again."));
            setBusy(false);
        }
    };

    return (
        <AuthShell headline={["Your next offer", "starts here."]} signature={name.trim() || undefined}>
            <AuthHeading title="Start your search" subtitle="Free, and no card needed." />
            <form onSubmit={submit} className="space-y-6">
                {error && <FormError>{error}</FormError>}
                <Field label="Full name" required autoFocus autoComplete="name" maxLength={80} placeholder="Tolu Adeyemi" value={name} onChange={setName} />
                <Field label="Email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} />
                <PasswordField value={password} onChange={setPassword} autoComplete="new-password" minLength={8} hint="At least 8 characters." />
                <SubmitButton loading={busy}>Create my account</SubmitButton>
                <p className="text-[15px] leading-[23px] text-ink-3">
                    By creating an account you agree to the{" "}
                    <Link href="/terms" className="text-ink underline underline-offset-2 hover:text-brand">
                        terms
                    </Link>{" "}
                    and{" "}
                    <Link href="/privacy" className="text-ink underline underline-offset-2 hover:text-brand">
                        privacy policy
                    </Link>
                    .
                </p>
            </form>
            <p className="mt-8 text-base text-ink-3">
                Already have one?{" "}
                <Link href="/login" className={authLink}>
                    Log in
                </Link>
            </p>
        </AuthShell>
    );
}
