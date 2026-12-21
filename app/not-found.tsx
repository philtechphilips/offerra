"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { Logo } from "@/components/dashboard/Sidebar";
import { PillLink, SectionChip, useHydrated } from "@/components/landing/shared";
import { useAuthStore } from "@/app/store/authStore";

export default function NotFound() {
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const hydrated = useHydrated();
    const signedIn = hydrated && isLoggedIn;

    return (
        <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#F7F7FA] px-6 py-6 sm:px-10 sm:py-8">
            {/* Same faint grid as the landing hero */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#EBEBF1_1px,transparent_1px),linear-gradient(to_bottom,#EBEBF1_1px,transparent_1px)] bg-[size:64px_64px] bg-[position:center_center] [mask-image:radial-gradient(ellipse_50%_55%_at_50%_50%,#000_30%,transparent_85%)]"
            />

            <Logo className="relative" />

            <main data-rise-group className="relative flex flex-1 flex-col items-center justify-center py-16 text-center">
                <SectionChip>Error 404</SectionChip>
                <h1 className="mt-6 text-[44px] font-medium leading-[48px] tracking-[-0.035em] text-[#0B0B0D] sm:text-[64px] sm:leading-[68px]">
                    Page not found
                </h1>
                <p className="mt-5 max-w-[440px] text-[17px] leading-[27px] text-[#5B5C63]">
                    The page you&apos;re looking for doesn&apos;t exist or has moved.
                </p>
                <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
                    {signedIn ? (
                        <PillLink href="/dashboard" iconAfter={ArrowRight}>
                            Go to dashboard
                        </PillLink>
                    ) : (
                        <PillLink href="/" icon={ArrowLeft}>
                            Back to home
                        </PillLink>
                    )}
                    {signedIn ? (
                        <PillLink href="/" tone="outline">
                            Back to home
                        </PillLink>
                    ) : (
                        <PillLink href="/login" tone="outline">
                            Sign in
                        </PillLink>
                    )}
                </div>
            </main>
        </div>
    );
}
