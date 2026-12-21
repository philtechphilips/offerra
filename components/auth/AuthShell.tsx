"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, Eye, EyeOff, Lock } from "lucide-react";
import { Logo } from "@/components/dashboard/Sidebar";
import { cn } from "@/app/lib/utils";

const PANEL_COPY = {
    signin: {
        title: ["Every application,", "right where you left it."],
        points: ["Your board, CVs and letters are waiting", "Follow-ups due this week, in one place", "Interview notes linked to each role"],
    },
    signup: {
        title: ["Your whole job search,", "in one calm place."],
        points: ["Save jobs from 50+ boards in one click", "Tailor your CV and letter for each role", "Practise for the interview before it happens"],
    },
} as const;

/**
 * Two-column auth layout: the form on the left, a brand panel with a look at the dashboard on the right.
 * On small screens only the form shows.
 */
export function AuthShell({
    children,
    mode = "signin",
}: {
    children: React.ReactNode;
    mode?: "signin" | "signup";
}) {
    const copy = PANEL_COPY[mode];
    return (
        <div className="min-h-screen bg-white lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            <div className="flex min-h-screen flex-col px-6 py-6 sm:px-10 sm:py-8">
                <Logo />
                <main className="flex flex-1 items-start justify-center pb-12 pt-14 sm:items-center sm:pt-12">
                    <div data-rise className="w-full max-w-[400px]">{children}</div>
                </main>
                <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] leading-[18px] text-ink-4">
                    <span>© {new Date().getFullYear()} Offerra</span>
                    <Link href="/terms" className="transition-colors hover:text-ink">
                        Terms
                    </Link>
                    <Link href="/privacy" className="transition-colors hover:text-ink">
                        Privacy
                    </Link>
                    <Link href="/contact" className="transition-colors hover:text-ink">
                        Contact
                    </Link>
                </footer>
            </div>

            <aside aria-hidden className="hidden p-3 lg:block">
                <div className="relative flex h-full min-h-[680px] flex-col overflow-hidden rounded-[28px] bg-brand">
                    <div className="pointer-events-none absolute -right-[180px] -top-[200px]">
                        <div className="relative h-[620px] w-[620px]">
                            <span className="absolute inset-0 rounded-full border border-white/15" />
                            <span className="absolute inset-[100px] rounded-full border border-white/15" />
                            <span className="absolute inset-[200px] rounded-full border border-white/15" />
                        </div>
                    </div>

                    <div data-rise-group className="relative px-12 pt-14 xl:px-16 xl:pt-16">
                        <p className="text-[36px] font-medium leading-[42px] tracking-[-0.035em] text-white xl:text-[44px] xl:leading-[48px]">
                            {copy.title[0]}
                            <br />
                            {copy.title[1]}
                        </p>
                        <ul className="mt-7 space-y-3">
                            {copy.points.map((p) => (
                                <li key={p} className="flex items-center gap-3 text-[15px] leading-[22px] text-white/85">
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                                        <Check className="h-3 w-3 text-white" strokeWidth={3} />
                                    </span>
                                    {p}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div data-rise style={{ "--rise-delay": "260ms" } as React.CSSProperties} className="relative mt-auto pl-12 pt-12 xl:pl-16">
                        <Image
                            src="/landing/hero-dashboard.webp"
                            alt=""
                            width={2400}
                            height={1280}
                            sizes="60vw"
                            className="-mb-px h-auto w-[860px] max-w-none"
                        />
                    </div>
                </div>
            </aside>
        </div>
    );
}

/** Title + subtitle at the top of an auth form. */
export function AuthHeading({ title, subtitle }: { title: React.ReactNode; subtitle?: React.ReactNode }) {
    return (
        <div className="mb-8">
            <h1 className="text-[32px] font-medium leading-[38px] tracking-[-0.025em] text-ink">{title}</h1>
            {subtitle && <p className="mt-2 text-[15px] leading-[22px] text-ink-3">{subtitle}</p>}
        </div>
    );
}

export function FormError({ children }: { children: React.ReactNode }) {
    return (
        <div role="alert" className="rounded-[10px] border border-danger/20 bg-danger-bg px-3.5 py-2.5 text-[13px] leading-[18px] text-danger">
            {children}
        </div>
    );
}

const fieldInput =
    "h-[46px] w-full rounded-[10px] border border-line bg-white pl-10 text-sm text-ink placeholder:text-ink-4 outline-none transition-colors hover:border-line-strong focus:border-brand focus:ring-4 focus:ring-brand/10";

export function Field({
    label,
    icon,
    type = "text",
    placeholder,
    value,
    onChange,
    autoComplete,
    required = false,
    id,
}: {
    label: string;
    icon: React.ReactNode;
    type?: string;
    placeholder?: string;
    value: string;
    onChange: (v: string) => void;
    autoComplete?: string;
    required?: boolean;
    id?: string;
}) {
    const inputId = id ?? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    return (
        <div className="space-y-1.5">
            <label htmlFor={inputId} className="text-[13px] font-medium leading-[18px] text-ink-2">
                {label}
            </label>
            <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4">{icon}</span>
                <input
                    id={inputId}
                    type={type}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    required={required}
                    className={cn(fieldInput, "pr-4")}
                />
            </div>
        </div>
    );
}

export function PasswordField({
    label = "Password",
    value,
    onChange,
    show,
    onToggle,
    autoComplete,
    placeholder = "••••••••",
    rightLabel,
    minLength,
    id,
}: {
    label?: string;
    value: string;
    onChange: (v: string) => void;
    show: boolean;
    onToggle: () => void;
    autoComplete?: string;
    placeholder?: string;
    rightLabel?: React.ReactNode;
    minLength?: number;
    id?: string;
}) {
    const inputId = id ?? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between">
                <label htmlFor={inputId} className="text-[13px] font-medium leading-[18px] text-ink-2">
                    {label}
                </label>
                {rightLabel}
            </div>
            <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4">
                    <Lock className="h-4 w-4" />
                </span>
                <input
                    id={inputId}
                    type={show ? "text" : "password"}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    minLength={minLength}
                    required
                    className={cn(fieldInput, "pr-12")}
                />
                <button
                    type="button"
                    onClick={onToggle}
                    aria-label={show ? "Hide password" : "Show password"}
                    aria-pressed={show}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-4 transition-colors hover:bg-soft hover:text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15"
                >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
            </div>
        </div>
    );
}

export function Checkbox({
    checked,
    onChange,
    children,
}: {
    checked: boolean;
    onChange: (v: boolean) => void;
    children: React.ReactNode;
}) {
    return (
        <label className="group flex cursor-pointer select-none items-start gap-2.5">
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
            <span
                aria-hidden
                className={cn(
                    "mt-px flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-brand/15",
                    checked ? "border-brand bg-brand" : "border-line-strong bg-white group-hover:border-ink-4"
                )}
            >
                {checked && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
            </span>
            <span className="text-[13px] leading-5 text-ink-3">{children}</span>
        </label>
    );
}

export function SubmitButton({ loading, children, loadingLabel }: { loading: boolean; children: React.ReactNode; loadingLabel: string }) {
    return (
        <button
            type="submit"
            disabled={loading}
            className="flex h-[46px] w-full items-center justify-center gap-2 rounded-[10px] bg-brand text-sm font-medium text-white transition-colors hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25 active:scale-[0.99] disabled:opacity-60"
        >
            {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />}
            {loading ? loadingLabel : children}
        </button>
    );
}

export function GoogleButton({
    onClick,
    label = "Continue with Google",
}: {
    onClick: () => void;
    label?: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex h-[46px] w-full items-center justify-center gap-3 rounded-[10px] border border-line-strong bg-white text-sm font-medium text-ink transition-colors hover:bg-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 active:scale-[0.99]"
        >
            <GoogleIcon />
            {label}
        </button>
    );
}

export function OrDivider({ label = "or" }: { label?: string }) {
    return (
        <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-line" />
            <span className="text-[13px] leading-[18px] text-ink-4">{label}</span>
            <div className="h-px flex-1 bg-line" />
        </div>
    );
}

/** Small centred result card used after a reset email is sent or a password is changed. */
export function AuthResult({
    icon: Icon,
    title,
    children,
    action,
}: {
    icon: React.ComponentType<{ className?: string }>;
    title: React.ReactNode;
    children: React.ReactNode;
    action?: React.ReactNode;
}) {
    return (
        <div>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ok-bg text-ok">
                <Icon className="h-6 w-6" />
            </span>
            <h1 className="mt-6 text-[32px] font-medium leading-[38px] tracking-[-0.025em] text-ink">{title}</h1>
            <div className="mt-2 text-[15px] leading-[22px] text-ink-3">{children}</div>
            {action && <div className="mt-8">{action}</div>}
        </div>
    );
}

function GoogleIcon() {
    return (
        <svg viewBox="0 0 48 48" className="h-[18px] w-[18px]" aria-hidden>
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.6 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="M6.3 14.1l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.1z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.4 26.7 36 24 36c-5.2 0-9.6-3.4-11.2-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C40.9 35.4 44 30.1 44 24c0-1.2-.1-2.4-.4-3.5z" />
        </svg>
    );
}
