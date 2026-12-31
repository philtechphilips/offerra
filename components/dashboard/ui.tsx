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
                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] font-medium",
                size === "sm" ? "px-2.5 py-1 text-sm leading-5" : "px-3 py-1.5 text-sm leading-5",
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
    interview: "violet",
    offer: "green",
    rejected: "red",
};

export const stageLabel: Record<string, string> = {
    tracking: "Saved",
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

type ButtonVariant = "primary" | "danger" | "secondary" | "dark" | "light" | "ghost" | "outline-light";

const buttonVariant: Record<ButtonVariant, string> = {
    danger: "bg-danger text-white hover:bg-[#962E09]",
    primary: "bg-brand text-white hover:bg-brand-deep",
    secondary: "border border-line-strong bg-white text-ink hover:border-brand-300 hover:bg-brand-50",
    dark: "bg-ink text-white hover:bg-black",
    light: "bg-white text-ink hover:bg-white/90",
    ghost: "text-ink-2 hover:bg-soft hover:text-ink",
    "outline-light": "border border-white/25 text-white hover:bg-white/10",
};

const buttonSize = {
    sm: "h-9 gap-1.5 rounded-[10px] px-3.5 text-sm",
    md: "h-11 gap-2 rounded-[11px] px-[18px] text-[15px]",
    lg: "h-[52px] gap-2 rounded-xl px-5 text-base",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: keyof typeof buttonSize;
    icon?: ComponentType<{ className?: string }>;
    iconRight?: ComponentType<{ className?: string }>;
    loading?: boolean;
    href?: string;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    { variant = "secondary", size = "md", icon: Icon, iconRight: IconRight, loading, href, className, children, disabled, ...rest },
    ref
) {
    const classes = cn(
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap font-display font-medium transition-colors outline-none focus-visible:ring-4 focus-visible:ring-brand/20 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50",
        buttonVariant[variant],
        buttonSize[size],
        className
    );
    const content = (
        <>
            {loading ? (
                <Loader2 className={cn("shrink-0 animate-spin", size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]")} />
            ) : (
                Icon && <Icon className={cn("shrink-0", size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]")} />
            )}
            {children}
            {IconRight && !loading && <IconRight className={cn("shrink-0", size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]")} />}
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
        <div data-reveal className={cn("rounded-[20px] border border-line bg-white", className)} {...rest}>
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
                <h3 className="font-display text-[19px] font-medium leading-[26px] tracking-[-0.015em] text-ink">{title}</h3>
                {subtitle && <p className="mt-0.5 text-sm text-ink-3">{subtitle}</p>}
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
        <div data-reveal className="flex flex-col gap-5 pt-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 space-y-1.5">
                {eyebrow}
                <h1 className="font-display text-[30px] font-medium leading-[36px] tracking-[-0.03em] text-ink sm:text-[36px] sm:leading-[42px]">
                    {title}
                </h1>
                {subtitle && <div className="max-w-[640px] text-base leading-6 text-ink-3">{subtitle}</div>}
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
                <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">
                    {n}
                </span>
                <div className="min-w-0">
                    <div className="font-display text-[17px] font-medium leading-6 text-ink">{title}</div>
                    {subtitle && <div className="truncate text-sm text-ink-3">{subtitle}</div>}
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
        <div className={cn("inline-flex gap-0.5 rounded-xl bg-soft p-1", full && "flex w-full", className)}>
            {options.map((o) => {
                const active = o.value === value;
                return (
                    <button
                        key={o.value}
                        type="button"
                        onClick={() => onChange(o.value)}
                        className={cn(
                            "whitespace-nowrap rounded-[9px] border px-3.5 py-[7px] text-sm font-medium leading-5 transition-colors outline-none focus-visible:ring-4 focus-visible:ring-brand/15",
                            full && "flex-1",
                            active ? "border-line-strong bg-white text-ink" : "border-transparent text-ink-3 hover:text-ink"
                        )}
                    >
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}

const avatarTones = ["#2350F0", "#0A8FC2", "#5B3FC4", "#1F7A4D", "#B4530A", "#46557F", "#B02A4C", "#0F766E"];

/** A company's initial on a coloured tile; the colour is stable per name. */
export function CompanyMark({ name, size = 34, className }: { name?: string | null; size?: number; className?: string }) {
    const label = (name ?? "").trim();
    const letter = label ? label[0].toUpperCase() : "?";
    let hash = 0;
    for (let i = 0; i < label.length; i++) hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
    return (
        <span
            style={{ width: size, height: size, fontSize: size * 0.45, borderRadius: size * 0.26, backgroundColor: avatarTones[hash % avatarTones.length] }}
            className={cn(
                "flex shrink-0 items-center justify-center font-semibold leading-none text-white",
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
                <span className="block truncate text-[15px] font-medium leading-[22px] text-ink">{title}</span>
                {meta && <span className="block truncate text-sm leading-5 text-ink-3">{meta}</span>}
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
        <div className="flex items-center gap-2 text-sm font-medium leading-5 text-ink-2">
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
            <div className="mt-4 font-display text-[18px] font-medium leading-6 text-ink">{title}</div>
            {body && <p className="mt-1.5 max-w-[380px] text-[15px] leading-[23px] text-ink-3">{body}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

export const inputClass =
    "h-[46px] w-full rounded-xl border border-line-strong bg-white px-3.5 text-[15px] text-ink placeholder:text-ink-4 outline-none transition-colors hover:border-brand-300 focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:bg-soft disabled:text-ink-3";

export const textareaClass =
    "w-full resize-none rounded-xl border border-line-strong bg-white p-4 text-[15px] leading-6 text-ink placeholder:text-ink-4 outline-none transition-colors hover:border-brand-300 focus:border-brand focus:ring-4 focus:ring-brand/10";

/** Numbers side by side with hairlines between them, instead of a card each. */
export function StatStrip({ items }: { items: { label: string; value: ReactNode; note?: ReactNode }[] }) {
    return (
        <dl data-reveal className="grid grid-cols-2 border-y border-line lg:grid-cols-4">
            {items.map((item, i) => (
                <div
                    key={item.label}
                    className={cn(
                        "min-w-0 py-5 pr-4 lg:border-l lg:pl-7 lg:first:border-l-0 lg:first:pl-0",
                        "border-line",
                        i % 2 === 1 && "border-l pl-5",
                        i > 1 && "border-t lg:border-t-0"
                    )}
                >
                    <dd className="font-display text-[34px] font-medium leading-[40px] tracking-[-0.03em] text-ink">{item.value}</dd>
                    <dt className="mt-1 text-[15px] font-medium leading-[22px] text-ink">{item.label}</dt>
                    {item.note && <dd className="text-sm text-ink-3">{item.note}</dd>}
                </div>
            ))}
        </dl>
    );
}

/** A label above any form control. */
export function FormField({ label, hint, required, children }: { label: ReactNode; hint?: ReactNode; required?: boolean; children: ReactNode }) {
    return (
        <label className="block space-y-1.5">
            <span className="block text-sm font-medium text-ink">
                {label}
                {required && <span className="text-danger"> *</span>}
            </span>
            {children}
            {hint && <span className="block text-sm text-ink-3">{hint}</span>}
        </label>
    );
}
