"use client";

import Link from "next/link";
import { forwardRef } from "react";
import type { ButtonHTMLAttributes, ComponentType, ReactNode } from "react";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/app/lib/utils";

/* Shared building blocks for the dashboard, matching the Offerra Figma file. */

type Tone = "blue" | "green" | "amber" | "violet" | "gray" | "red" | "dark";

const toneClass: Record<Tone, string> = {
    blue: "bg-brand-50 text-brand-deep",
    green: "bg-ok-bg text-ok",
    amber: "bg-warn-bg text-warn",
    violet: "bg-violet-bg text-violet",
    gray: "bg-soft text-ink-2",
    red: "bg-danger-bg text-danger",
    dark: "bg-white/10 text-white",
};

const dotClass: Record<Tone, string> = {
    blue: "bg-brand",
    green: "bg-ok",
    amber: "bg-warn",
    violet: "bg-violet",
    gray: "bg-ink-3",
    red: "bg-danger",
    dark: "bg-white",
};

export function Chip({
    tone = "gray",
    dot = false,
    icon: Icon,
    size = "sm",
    className,
    children,
}: {
    tone?: Tone;
    dot?: boolean;
    icon?: ComponentType<{ className?: string }>;
    size?: "sm" | "md";
    className?: string;
    children: ReactNode;
}) {
    return (
        <span
            className={cn(
                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-medium",
                size === "sm" ? "px-[9px] py-1 text-xs leading-4" : "px-3 py-[7px] text-[13px] leading-4",
                toneClass[tone],
                className
            )}
        >
            {dot && <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClass[tone])} />}
            {Icon && <Icon className="h-3 w-3 shrink-0" />}
            {children}
        </span>
    );
}

/** A job's stage as a dotted chip. */
export const stageTone: Record<string, Tone> = {
    tracking: "gray",
    applied: "blue",
    interview: "amber",
    offer: "green",
    rejected: "red",
};

export const stageLabel: Record<string, string> = {
    tracking: "Tracking",
    applied: "Applied",
    interview: "Interview",
    offer: "Offer",
    rejected: "Rejected",
};

export const stageBar: Record<string, string> = {
    tracking: "bg-ink-4",
    applied: "bg-brand",
    interview: "bg-warn-dot",
    offer: "bg-ok-dot",
    rejected: "bg-danger",
};

export function StageChip({ status }: { status: string }) {
    return (
        <Chip tone={stageTone[status] ?? "gray"} dot>
            {stageLabel[status] ?? status}
        </Chip>
    );
}

type ButtonVariant = "primary" | "secondary" | "dark" | "light" | "ghost" | "outline-light";

const buttonVariant: Record<ButtonVariant, string> = {
    primary: "bg-brand text-white hover:bg-brand-deep",
    secondary: "border border-line-strong bg-white text-ink hover:bg-soft",
    dark: "bg-night text-white hover:bg-black",
    light: "bg-white text-ink hover:bg-white/90",
    ghost: "text-ink-2 hover:bg-soft hover:text-ink",
    "outline-light": "border border-white/25 text-white hover:bg-white/10",
};

const buttonSize = {
    sm: "h-8 gap-1.5 rounded-lg px-3 text-[13px]",
    md: "h-[42px] gap-2 rounded-[10px] px-4 text-sm",
    lg: "h-12 gap-2 rounded-[10px] px-4 text-sm",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: keyof typeof buttonSize;
    icon?: ComponentType<{ className?: string }>;
    loading?: boolean;
    href?: string;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    { variant = "secondary", size = "md", icon: Icon, loading, href, className, children, disabled, ...rest },
    ref
) {
    const classes = cn(
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap font-medium transition-colors active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        buttonVariant[variant],
        buttonSize[size],
        className
    );
    const content = (
        <>
            {loading ? (
                <Loader2 className={cn("shrink-0 animate-spin", size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4")} />
            ) : (
                Icon && <Icon className={cn("shrink-0", size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4")} />
            )}
            {children}
        </>
    );
    if (href) {
        return (
            <Link href={href} className={classes}>
                {content}
            </Link>
        );
    }
    return (
        <button ref={ref} className={classes} disabled={disabled || loading} {...rest}>
            {content}
        </button>
    );
});

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
    return (
        <div data-reveal className={cn("rounded-2xl border border-line bg-white", className)} {...rest}>
            {children}
        </div>
    );
}

export function CardHead({
    title,
    subtitle,
    action,
    className,
}: {
    title: ReactNode;
    subtitle?: ReactNode;
    action?: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn("flex items-center justify-between gap-4", className)}>
            <div className="min-w-0">
                <h3 className="text-base font-semibold leading-[22px] tracking-[-0.01em] text-ink">{title}</h3>
                {subtitle && <p className="mt-0.5 text-[13px] leading-[18px] text-ink-3">{subtitle}</p>}
            </div>
            {action}
        </div>
    );
}

export function PageHead({
    eyebrow,
    title,
    subtitle,
    actions,
}: {
    eyebrow?: ReactNode;
    title: ReactNode;
    subtitle?: ReactNode;
    actions?: ReactNode;
}) {
    return (
        <div data-reveal className="flex flex-col gap-4 pt-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 space-y-1.5">
                {eyebrow}
                <h1 className="text-[28px] font-medium leading-[34px] tracking-[-0.025em] text-ink sm:text-[32px] sm:leading-[38px]">
                    {title}
                </h1>
                {subtitle && <div className="text-sm leading-5 text-ink-3">{subtitle}</div>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
        </div>
    );
}

/** A white card that starts with a numbered step, as on the AI tool screens. */
export function StepCard({
    n,
    title,
    subtitle,
    children,
    className,
}: {
    n: number;
    title: ReactNode;
    subtitle?: ReactNode;
    children?: ReactNode;
    className?: string;
}) {
    return (
        <Card className={cn("space-y-3.5 p-5", className)}>
            <div className="flex items-center gap-3">
                <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-brand text-[13px] font-semibold text-white">
                    {n}
                </span>
                <div className="min-w-0">
                    <div className="text-[15px] font-semibold leading-5 text-ink">{title}</div>
                    {subtitle && <div className="mt-px truncate text-[13px] leading-[18px] text-ink-3">{subtitle}</div>}
                </div>
            </div>
            {children}
        </Card>
    );
}

export function Segmented<T extends string>({
    options,
    value,
    onChange,
    className,
    full = false,
}: {
    options: { value: T; label: ReactNode; count?: number }[];
    value: T;
    onChange: (value: T) => void;
    className?: string;
    full?: boolean;
}) {
    return (
        <div className={cn("inline-flex gap-0.5 rounded-[10px] bg-soft p-[3px]", full && "flex w-full", className)}>
            {options.map((o) => {
                const active = o.value === value;
                return (
                    <button
                        key={o.value}
                        type="button"
                        onClick={() => onChange(o.value)}
                        className={cn(
                            "whitespace-nowrap rounded-lg border px-3 py-1.5 text-[13px] font-medium leading-[18px] transition-colors",
                            full && "flex-1",
                            active ? "border-line bg-white text-ink" : "border-transparent text-ink-3 hover:text-ink"
                        )}
                    >
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}

const avatarTones = [
    "bg-ok-bg text-ok",
    "bg-warn-bg text-warn",
    "bg-violet-bg text-violet",
    "bg-brand-50 text-brand-deep",
    "bg-night text-white",
];

/** A company's initial on a soft tile; the colour is stable per name. */
export function CompanyMark({ name, size = 34, className }: { name?: string | null; size?: number; className?: string }) {
    const label = (name ?? "").trim();
    const letter = label ? label[0].toUpperCase() : "?";
    let hash = 0;
    for (let i = 0; i < label.length; i++) hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
    return (
        <span
            style={{ width: size, height: size }}
            className={cn(
                "flex shrink-0 items-center justify-center rounded-[10px] text-sm font-semibold",
                avatarTones[hash % avatarTones.length],
                className
            )}
        >
            {letter}
        </span>
    );
}

export function initials(name?: string | null) {
    const parts = String(name ?? "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "U";
    return parts.map((p) => p[0]).join("").slice(0, 2).toUpperCase();
}

export function Progress({ value, className, barClass = "bg-brand" }: { value: number; className?: string; barClass?: string }) {
    const pct = Math.max(0, Math.min(100, value));
    return (
        <div className={cn("h-1.5 w-full overflow-hidden rounded-[3px] bg-soft", className)}>
            <div className={cn("h-full rounded-[3px] transition-all", barClass)} style={{ width: `${pct}%` }} />
        </div>
    );
}

/** A circular score, e.g. readiness 78%. */
export function Ring({
    value,
    size = 104,
    stroke = 8,
    label,
    className,
    trackClass = "stroke-soft",
    barClass = "stroke-brand",
    textClass = "text-ink",
}: {
    value: number;
    size?: number;
    stroke?: number;
    label?: ReactNode;
    className?: string;
    trackClass?: string;
    barClass?: string;
    textClass?: string;
}) {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const pct = Math.max(0, Math.min(100, value));
    return (
        <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={trackClass} />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={c - (pct / 100) * c}
                    className={cn("transition-all duration-700", barClass)}
                />
            </svg>
            <span className={cn("absolute inset-0 flex items-center justify-center font-medium tracking-tight", textClass)}>
                {label ?? `${Math.round(pct)}%`}
            </span>
        </div>
    );
}

/** A selectable file row (resume picker). */
export function FileOption({
    selected,
    title,
    meta,
    onClick,
    icon: Icon,
    action,
}: {
    selected: boolean;
    title: ReactNode;
    meta?: ReactNode;
    onClick?: () => void;
    icon: ComponentType<{ className?: string }>;
    /** An extra control shown before the radio, e.g. a preview button. */
    action?: ReactNode;
}) {
    return (
        <div
            role="radio"
            aria-checked={selected}
            tabIndex={0}
            onClick={onClick}
            onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onClick?.();
                }
            }}
            className={cn(
                "flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-left outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/15",
                selected ? "border-brand bg-brand-50" : "border-line bg-white hover:border-line-strong"
            )}
        >
            <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px]", selected ? "bg-white text-brand" : "bg-soft text-ink-3")}>
                <Icon className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium leading-5 text-ink">{title}</span>
                {meta && <span className="mt-px block truncate text-xs leading-4 text-ink-3">{meta}</span>}
            </span>
            {action}
            <span
                className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                    selected ? "bg-brand text-white" : "border border-line-strong bg-white"
                )}
            >
                {selected && <Check className="h-3 w-3" strokeWidth={3} />}
            </span>
        </div>
    );
}

export function SectionLabel({ dot = "bg-brand", children }: { dot?: string; children: ReactNode }) {
    return (
        <div className="flex items-center gap-[7px] text-xs font-semibold uppercase leading-4 tracking-[0.06em] text-ink-4">
            <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
            {children}
        </div>
    );
}

export function EmptyState({
    icon: Icon,
    title,
    body,
    action,
    className,
}: {
    icon: ComponentType<{ className?: string }>;
    title: ReactNode;
    body?: ReactNode;
    action?: ReactNode;
    className?: string;
}) {
    return (
        <div data-reveal className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-soft text-ink-3">
                <Icon className="h-5 w-5" />
            </span>
            <div className="mt-3.5 text-[15px] font-semibold text-ink">{title}</div>
            {body && <p className="mt-1.5 max-w-sm text-[13px] leading-5 text-ink-3">{body}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

export const inputClass =
    "h-[42px] w-full rounded-[10px] border border-line bg-white px-3.5 text-sm text-ink placeholder:text-ink-4 outline-none transition-colors focus:border-brand focus:ring-4 focus:ring-brand/10";

export const textareaClass =
    "w-full resize-none rounded-xl border border-line bg-soft p-4 text-sm leading-[22px] text-ink-2 placeholder:text-ink-4 outline-none transition-colors focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10";
