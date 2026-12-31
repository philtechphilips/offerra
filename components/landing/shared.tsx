"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { ComponentType, ReactNode, RefObject } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { CHROME_STORE_URL } from "@/app/lib/constants";
import { useAuthStore } from "@/app/store/authStore";

/* Shared pieces for the marketing site (Figma: Offerra, "Landing v2"). */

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

/** Section headings on the marketing pages. */
export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
    return <h2 className={cn("font-display text-[38px] font-medium leading-[43px] tracking-[-0.04em] text-ink sm:text-[48px] sm:leading-[53px] lg:text-[58px] lg:leading-[63px]", className)}>{children}</h2>;
}

const tones = {
    blue: "bg-brand text-white hover:bg-brand-deep",
    dark: "bg-ink text-white hover:bg-black",
    white: "bg-white text-ink hover:bg-brand-50",
    outline: "border border-line-strong bg-white text-ink hover:border-brand-300 hover:bg-brand-50",
    "outline-light": "border border-white/40 text-white hover:bg-white/12",
};

const sizes = {
    sm: "h-11 gap-2 rounded-[11px] px-[18px] text-[15px]",
    md: "h-[54px] gap-2.5 rounded-[14px] px-6 text-[17px]",
};

export function PillLink({
    href,
    tone = "blue",
    size = "md",
    icon: Icon,
    iconAfter: IconAfter,
    external,
    className,
    children,
    onClick,
}: {
    href: string;
    tone?: keyof typeof tones;
    size?: keyof typeof sizes;
    icon?: ComponentType<{ className?: string }>;
    iconAfter?: ComponentType<{ className?: string }>;
    external?: boolean;
    className?: string;
    children: ReactNode;
    onClick?: () => void;
}) {
    const classes = cn(
        "group inline-flex shrink-0 items-center justify-center whitespace-nowrap font-display font-medium outline-none transition-[background-color,border-color,transform] duration-200 focus-visible:ring-4 focus-visible:ring-brand/25 active:scale-[0.985] motion-reduce:transition-none",
        tones[tone],
        sizes[size],
        className
    );
    const content = (
        <>
            {Icon && <Icon className="h-[19px] w-[19px] shrink-0" />}
            {children}
            {IconAfter && <IconAfter className="h-[19px] w-[19px] shrink-0 transition-transform duration-200 group-hover:translate-x-1" />}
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

export function StartButton({ tone = "blue", className, children = "Get started free" }: { tone?: keyof typeof tones; className?: string; children?: ReactNode }) {
    const href = useStartHref();
    return (
        <PillLink href={href} tone={tone} iconAfter={ArrowRight} className={className}>
            {href === "/dashboard" ? "Open your dashboard" : children}
        </PillLink>
    );
}

export function ChromeButton({ tone = "outline", size = "md", className }: { tone?: keyof typeof tones; size?: keyof typeof sizes; className?: string }) {
    return (
        <PillLink href={CHROME_STORE_URL} external tone={tone} size={size} className={className}>
            Add to Chrome
        </PillLink>
    );
}
