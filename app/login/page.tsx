"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Mail } from "lucide-react";
import api from "@/app/lib/api";
import { useAuthStore } from "@/app/store/authStore";
import { toast } from "sonner";
import {
    AuthHeading,
    AuthShell,
    Checkbox,
    Field,
    FormError,
    GoogleButton,
    OrDivider,
    PasswordField,
    SubmitButton,
} from "@/components/auth/AuthShell";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const router = useRouter();
    const { setAuth, isLoggedIn, token, _hasHydrated } = useAuthStore();

    useEffect(() => {
        if (_hasHydrated && isLoggedIn && token) {
            router.push("/dashboard");
        }
    }, [_hasHydrated, isLoggedIn, token, router]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");
        try {
            const response = await api.post("/login", { email, password });
            const data = response.data ?? {};
            if (!data.user || !data.access_token) {
                throw new Error("Unexpected sign-in response.");
            }
            setAuth(data.user, data.access_token);
            toast.success("Signed in successfully.");
            router.push("/dashboard");
        } catch (err: any) {
            setError(err.response?.data?.message || "Invalid credentials. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogle = () => {
        toast.info("Google sign-in is coming soon.");
    };

    return (
        <AuthShell mode="signin">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                <AuthHeading title="Sign in" subtitle="Welcome back. Pick up where you left off." />

                <form onSubmit={handleLogin} className="space-y-5">
                    {error && <FormError>{error}</FormError>}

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

                    <PasswordField
                        label="Password"
                        value={password}
                        onChange={setPassword}
                        show={showPassword}
                        onToggle={() => setShowPassword((s) => !s)}
                        autoComplete="current-password"
                        rightLabel={
                            <Link
                                href="/forgot-password"
                                className="text-[13px] font-medium leading-[18px] text-brand underline-offset-4 hover:underline"
                            >
                                Forgot password?
                            </Link>
                        }
                    />

                    <Checkbox checked={rememberMe} onChange={setRememberMe}>
                        Remember me
                    </Checkbox>

                    <SubmitButton loading={isLoading} loadingLabel="Signing in…">
                        Sign in
                    </SubmitButton>
                </form>

                <OrDivider />

                <GoogleButton onClick={handleGoogle} />

                <p className="mt-8 text-sm leading-5 text-ink-3">
                    Don&apos;t have an account?{" "}
                    <Link href="/signup" className="font-medium text-brand underline-offset-4 hover:underline">
                        Sign up
                    </Link>
                </p>
            </motion.div>
        </AuthShell>
    );
}
