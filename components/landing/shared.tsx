"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { ComponentType, ReactNode, RefObject } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Download } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { CHROME_STORE_URL } from "@/app/lib/constants";
import { useAuthStore } from "@/app/store/authStore";

/* Shared pieces for the marketing site, matching the Offerra Figma landing page. */

const noop = () => () => {};

/** True once the page has hydrated, so signed-in state can't cause a server/client mismatch. */
export function useHydrated() {
    return useSyncExternalStore(noop, () => true, () => false);
}

/**
 * Plays a looping prototype animation from the Figma file: steps advance after `durations[i]` ms
 * (each is the step's transition plus its "after delay"). Only runs while `ref` is on screen; with
 * reduced motion it holds `still`, a step that reads well on its own.
 */
export function useStepLoop(ref: RefObject<Element | null>, durations: number[], still = 0) {
    const inView = useInView(ref, { amount: 0.35 });
    const reduced = useReducedMotion();
    const running = inView && !reduced;
    const [step, setStep] = useState(0);

    useEffect(() => {
        if (!running) return;
        const t = setTimeout(() => setStep((s) => (s + 1) % durations.length), durations[step]);
        return () => clearTimeout(t);
    }, [running, step, durations]);

    return reduced ? still : step;
}

/** Where "Get started" should go: the dashboard for signed-in people, sign-up for everyone else. */
export function useStartHref() {
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const hydrated = useHydrated();
    return hydrated && isLoggedIn ? "/dashboard" : "/signup";
}

export function SectionChip({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <span
            className={cn(
                "inline-flex items-center rounded-full bg-[#DDE5FF] px-3.5 py-1.5 text-sm font-medium leading-5 text-[#1B3FC7]",
                className
            )}
        >
            {children}
        </span>
    );
}

export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <h2
            className={cn(
                "text-[36px] font-medium leading-[42px] tracking-[-0.03em] text-[#0B0B0D] sm:text-[44px] sm:leading-[50px] lg:text-[52px] lg:leading-[58px]",
                className
            )}
        >
            {children}
        </h2>
    );
}

// Colours and hover states from the Figma button components (State=Default / State=Hover).
const pill = {
    blue: "bg-brand text-white hover:bg-brand-deep",
    dark: "bg-[#0B0B0D] text-white hover:bg-[#2A2A33]",
    white: "bg-white text-[#0B0B0D] hover:bg-[#EEF1FE]",
    outline: "border border-[#D6D5CF] bg-white text-[#0B0B0D] hover:bg-[#EEF1FE]",
    "outline-light": "border border-white/50 text-white hover:bg-white/[0.12]",
};

// On hover the gap grows by 4px, so the icon nudges away from the label.
const pillSize = {
    sm: "h-[46px] gap-2.5 px-5 text-[15px] leading-5 hover:gap-3.5",
    md: "h-[52px] gap-2 px-6 text-base leading-[22px] hover:gap-3",
};

export function PillLink({
    href,
    tone = "blue",
    size = "md",
    icon: Icon,
    iconAfter,
    external,
    className,
    children,
    onClick,
}: {
    href: string;
    tone?: keyof typeof pill;
    size?: keyof typeof pillSize;
    icon?: ComponentType<{ className?: string }>;
    iconAfter?: ComponentType<{ className?: string }>;
    external?: boolean;
    className?: string;
    children: ReactNode;
    onClick?: () => void;
}) {
    const classes = cn(
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-medium transition-[background-color,gap,transform] duration-[180ms] ease-out active:scale-[0.98] motion-reduce:transition-none",
        pill[tone],
        pillSize[size],
        className
    );
    const IconAfter = iconAfter;
    const content = (
        <>
            {Icon && <Icon className="h-[18px] w-[18px] shrink-0" />}
            {children}
            {IconAfter && <IconAfter className="h-[18px] w-[18px] shrink-0" />}
        </>
    );
    if (external) {
        return (
            <a href={href} target="_blank" rel="noopener noreferrer" className={classes} onClick={onClick}>
                {content}
            </a>
        );
    }
    return (
        <Link href={href} className={classes} onClick={onClick}>
            {content}
        </Link>
    );
}

export function StartButton({ tone = "blue", className }: { tone?: keyof typeof pill; className?: string }) {
    const href = useStartHref();
    return (
        <PillLink href={href} tone={tone} iconAfter={ArrowRight} className={className}>
            {href === "/dashboard" ? "Open dashboard" : "Get started free"}
        </PillLink>
    );
}

export function ChromeButton({
    tone = "outline",
    size = "md",
    className,
}: {
    tone?: keyof typeof pill;
    size?: keyof typeof pillSize;
    className?: string;
}) {
    return (
        <PillLink href={CHROME_STORE_URL} external tone={tone} size={size} icon={size === "md" ? Download : undefined} iconAfter={size === "sm" ? Download : undefined} className={className}>
            Add to Chrome
        </PillLink>
    );
}

/** A tick in a small circle, used in the feature checklists and the pricing letter. */
export function CheckItem({
    children,
    circle = "#EEF1FE",
    tick = "#2350F0",
    className,
}: {
    children: ReactNode;
    /** Circle and tick colours. */
    circle?: string;
    tick?: string;
    className?: string;
}) {
    return (
        <li className={cn("flex items-center gap-2.5", className)}>
            <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full" style={{ background: circle }}>
                <Check className="h-3 w-3" style={{ color: tick }} strokeWidth={2.5} />
            </span>
            {children}
        </li>
    );
}
