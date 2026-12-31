"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/app/lib/api";
import { errorMessage } from "@/app/lib/errors";
import { useAuthStore } from "@/app/store/authStore";
import { AuthHeading, AuthShell, Field, FormError, PasswordField, SubmitButton, authLink } from "@/components/auth/AuthShell";

/** Where to go after logging in: the page someone was trying to open, if it is one of ours. */
function destination() {
    const next = new URLSearchParams(window.location.search).get("next") ?? "";
    return /^\/(dashboard|admin)(\/|\?|$)/.test(next) ? next : "/dashboard";
}

export default function LoginPage() {
    const router = useRouter();
    const { setAuth, isLoggedIn, token, _hasHydrated } = useAuthStore();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (_hasHydrated && isLoggedIn && token) router.replace(destination());
    }, [_hasHydrated, isLoggedIn, token, router]);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            const { data } = await api.post("/login", { email: email.trim(), password });
            setAuth(data.user, data.access_token);
        } catch (err) {
            setError(errorMessage(err, "That email and password don’t match. Try again."));
            setBusy(false);
        }
    };

    return (
        <AuthShell headline={["Right where", "you left it."]} signature="Tolu Adeyemi">
            <AuthHeading title="Welcome back" subtitle="Log in to pick up your search." />
            <form onSubmit={submit} className="space-y-6">
                {error && <FormError>{error}</FormError>}
                <Field label="Email" type="email" required autoFocus autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} />
                <PasswordField
                    value={password}
                    onChange={setPassword}
                    autoComplete="current-password"
                    aside={
                        <Link href="/forgot-password" className={`text-[15px] ${authLink}`}>
                            Forgot it?
                        </Link>
                    }
                />
                <SubmitButton loading={busy}>Log in</SubmitButton>
            </form>
            <p className="mt-8 text-base text-ink-3">
                New here?{" "}
                <Link href="/signup" className={authLink}>
                    Create a free account
                </Link>
            </p>
        </AuthShell>
    );
}
