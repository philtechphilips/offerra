"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import { Logo } from "@/components/dashboard/Sidebar";
import { Button, inputClass } from "@/components/dashboard/ui";
import { cn } from "@/app/lib/utils";
import { CompanyTile } from "@/components/landing/bits";
import { ScriptName } from "@/components/ScriptName";

/**
 * Login, sign up and password pages. The form sits on the left; on wide screens the four steps from
 * the landing page rise on the right, ending in an offer letter. While someone signs up, the letter
 * signs itself with the name they type.
 */
export function AuthShell({ children, headline, signature = "Your name here" }: { children: React.ReactNode; headline: [string, string]; signature?: string }) {
    return (
        <div className="min-h-dvh bg-white lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]">
            <div className="flex min-h-dvh flex-col px-6 py-7 sm:px-12 lg:px-14">
                <Logo />
                <main className="flex flex-1 items-center justify-center py-12">
                    <div data-rise className="w-full max-w-[420px]">
                        {children}
                    </div>
                </main>
                <footer className="flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-ink-3">
                    <Link href="/terms" className="hover:text-ink">
                        Terms
                    </Link>
                    <Link href="/privacy" className="hover:text-ink">
                        Privacy
                    </Link>
                    <Link href="/contact" className="hover:text-ink">
                        Contact
                    </Link>
                </footer>
            </div>

            <aside aria-hidden className="hidden p-4 lg:block">
                <div className="sticky top-4 h-[calc(100dvh-32px)] min-h-[680px] overflow-hidden rounded-[32px] bg-soft px-8 pt-12 xl:px-12 xl:pt-14">
                    <p data-rise className="relative z-10 max-w-[440px] font-display text-[42px] font-medium leading-[47px] tracking-[-0.04em] text-ink xl:text-[54px] xl:leading-[59px]">
                        {headline[0]}
                        <br />
                        {headline[1]}
                    </p>
                    <div className="absolute inset-x-8 bottom-8 top-10 grid grid-cols-[1fr_1fr_1fr_1.95fr] items-end gap-3 xl:inset-x-12 xl:bottom-12">
                        <Lane name="Saved" height="25%" delay={0} jobs={["Kuda"]} />
                        <Lane name="Applied" height="40%" delay={90} jobs={["Stripe", "Vercel"]} />
                        <Lane name="Interview" height="54%" delay={180} jobs={["Paystack", "Andela"]} />
                        <div style={{ height: "68%", "--rise-delay": "270ms" } as React.CSSProperties} data-rise className="flex min-w-0 flex-col rounded-[22px] bg-brand p-3 text-white">
                            <span className="px-1.5 pb-3 pt-1 font-display text-[17px] font-medium">Offer</span>
                            <div className="flex min-h-0 flex-1 flex-col rounded-[16px] bg-white p-5 text-ink">
                                <CompanyTile name="Shopify" size={34} />
                                <p className="mt-4 text-base font-medium leading-[22px]">We’d love you to join us.</p>
                                <p className="mt-2 text-[15px] leading-[22px] text-ink-3">Start date 11 January 2027</p>
                                <div className="mt-auto [container-type:inline-size]">
                                    {/* Long names sign a little smaller, so nothing is cut off. */}
                                    <p style={{ fontSize: `min(60px, calc(100cqw / ${Math.max(6, signature.length) * 0.335}))` }} className={cn("whitespace-nowrap pt-2 font-signature leading-[1.1]", signature === "Your name here" ? "text-brand-300" : "text-brand")}>
                                        <ScriptName>{signature}</ScriptName>
                                    </p>
                                    <p className="border-t border-line-strong pt-2.5 text-[15px] text-ink-3">Signed by you</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </aside>
        </div>
    );
}

function Lane({ name, height, delay, jobs }: { name: string; height: string; delay: number; jobs: string[] }) {
    return (
        <div data-rise style={{ height, "--rise-delay": `${delay}ms` } as React.CSSProperties} className="flex min-w-0 flex-col gap-2.5 overflow-hidden rounded-[22px] bg-brand-100 p-2.5">
            <span className="px-1.5 pb-0.5 pt-1 font-display text-[17px] font-medium text-ink">{name}</span>
            {jobs.map((job) => (
                <span key={job} className="flex min-w-0 flex-col gap-2.5 rounded-[14px] bg-white p-2.5">
                    <CompanyTile name={job} size={32} />
                    <span className="truncate text-[15px] font-medium leading-5 text-ink">{job}</span>
                </span>
            ))}
        </div>
    );
}

export function AuthHeading({ title, subtitle }: { title: React.ReactNode; subtitle?: React.ReactNode }) {
    return (
        <div className="mb-9">
            <h1 className="font-display text-[40px] font-medium leading-[46px] tracking-[-0.04em] text-ink">{title}</h1>
            {subtitle && <p className="mt-2.5 text-[17px] leading-[26px] text-ink-3">{subtitle}</p>}
        </div>
    );
}

export function FormError({ children }: { children: React.ReactNode }) {
    return (
        <p role="alert" className="rounded-2xl bg-danger-bg px-4 py-3.5 text-[15px] leading-[22px] text-danger">
            {children}
        </p>
    );
}

const control = cn(inputClass, "h-[52px] rounded-[14px] px-4 text-base");

export function Field({ label, value, onChange, ...rest }: { label: string; value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
    const id = useId();
    return (
        <div className="space-y-2">
            <label htmlFor={id} className="block text-base font-medium text-ink">
                {label}
            </label>
            <input id={id} value={value} onChange={(e) => onChange(e.target.value)} className={control} {...rest} />
        </div>
    );
}

export function PasswordField({ label = "Password", value, onChange, aside, hint, ...rest }: { label?: string; value: string; onChange: (v: string) => void; aside?: React.ReactNode; hint?: React.ReactNode } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
    const id = useId();
    const [shown, setShown] = useState(false);
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <label htmlFor={id} className="text-base font-medium text-ink">
                    {label}
                </label>
                {aside}
            </div>
            <div className="relative">
                <input id={id} type={shown ? "text" : "password"} required value={value} onChange={(e) => onChange(e.target.value)} className={cn(control, "pr-14")} {...rest} />
                <button type="button" onClick={() => setShown((s) => !s)} aria-label={shown ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[10px] text-ink-4 outline-none hover:bg-soft hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/20">
                    {shown ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
            </div>
            {hint && <p className="text-[15px] text-ink-3">{hint}</p>}
        </div>
    );
}

export function SubmitButton({ loading, children }: { loading: boolean; children: React.ReactNode }) {
    return (
        <Button type="submit" variant="primary" size="lg" loading={loading} className="h-[54px] w-full rounded-[14px] text-[17px]">
            {children}
        </Button>
    );
}

export function AuthResult({ title, children, action }: { title: React.ReactNode; children: React.ReactNode; action?: React.ReactNode }) {
    return (
        <div>
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ok-bg text-ok">
                <Check className="h-7 w-7" strokeWidth={2.4} />
            </span>
            <h1 className="mt-7 font-display text-[40px] font-medium leading-[46px] tracking-[-0.04em] text-ink">{title}</h1>
            <div className="mt-2.5 text-[17px] leading-[26px] text-ink-3">{children}</div>
            {action && <div className="mt-9">{action}</div>}
        </div>
    );
}

export const authLink = "font-medium text-brand hover:text-brand-deep";
