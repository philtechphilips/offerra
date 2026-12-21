"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Mail, User } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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

export default function SignupPage() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [agree, setAgree] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const router = useRouter();
    const { setAuth, isLoggedIn, token, _hasHydrated } = useAuthStore();

    useEffect(() => {
        if (_hasHydrated && isLoggedIn && token) {
            router.push("/dashboard");
        }
    }, [_hasHydrated, isLoggedIn, token, router]);

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!agree) {
            setError("Please accept the Terms and Privacy Policy to continue.");
            return;
        }
        setIsLoading(true);
        setError("");
        try {
            const response = await api.post("/register", {
                name,
                email,
                password,
                password_confirmation: password,
            });
            const data = response.data ?? {};
            if (!data.user || !data.access_token) {
                throw new Error("Unexpected sign-up response.");
            }
            setAuth(data.user, data.access_token);
            toast.success("Account created! Welcome to Offerra.");
            router.push("/dashboard");
        } catch (err: any) {
            setError(err.response?.data?.message || "Registration failed. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogle = () => {
        toast.info("Google sign-up is coming soon.");
    };

    return (
        <AuthShell mode="signup">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                <AuthHeading title="Create your account" subtitle="Free to start. Takes less than a minute." />

                <form onSubmit={handleSignup} className="space-y-5">
                    {error && <FormError>{error}</FormError>}

                    <Field
                        label="Full name"
                        icon={<User className="h-4 w-4" />}
                        type="text"
                        placeholder="Your name"
                        value={name}
                        onChange={setName}
                        autoComplete="name"
                        required
                    />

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
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                    />

                    <Checkbox checked={agree} onChange={setAgree}>
                        I agree to the{" "}
                        <Link href="/terms" className="font-medium text-ink underline underline-offset-2">
                            Terms
                        </Link>{" "}
                        and{" "}
                        <Link href="/privacy" className="font-medium text-ink underline underline-offset-2">
                            Privacy Policy
                        </Link>
                        .
                    </Checkbox>

                    <SubmitButton loading={isLoading} loadingLabel="Creating account…">
                        Create account
                    </SubmitButton>
                </form>

                <OrDivider />

                <GoogleButton onClick={handleGoogle} label="Sign up with Google" />

                <p className="mt-8 text-sm leading-5 text-ink-3">
                    Already have an account?{" "}
                    <Link href="/login" className="font-medium text-brand underline-offset-4 hover:underline">
                        Sign in
                    </Link>
                </p>
            </motion.div>
        </AuthShell>
    );
}
