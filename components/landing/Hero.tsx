"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { useBillingEnabled } from "@/app/lib/useBillingEnabled";
import { ChromeButton, SectionChip, StartButton } from "./shared";

export function Hero() {
    const billingEnabled = useBillingEnabled();
    const freeBeta = billingEnabled !== true;

    return (
        <section className="relative overflow-hidden bg-[#F7F7FA] px-4 pb-16 pt-32 sm:px-6 sm:pt-[160px] lg:pb-[120px]">
            {/* Faint grid behind the headline */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-[760px] bg-[linear-gradient(to_right,#EBEBF1_1px,transparent_1px),linear-gradient(to_bottom,#EBEBF1_1px,transparent_1px)] bg-[size:64px_64px] bg-[position:center_top] [mask-image:radial-gradient(ellipse_55%_60%_at_50%_42%,#000_35%,transparent_85%)]"
            />

            <div data-rise-group className="relative mx-auto flex max-w-[600px] flex-col items-center gap-6 text-center">
                {freeBeta && <SectionChip>Free during beta — every feature unlocked</SectionChip>}
                <h1 className="text-[44px] font-medium leading-[48px] tracking-[-0.035em] text-[#0B0B0D] sm:text-[60px] sm:leading-[64px] lg:text-[72px] lg:leading-[76px]">
                    Apply faster.
                    <br />
                    Track everything.
                </h1>
                <p className="text-[17px] leading-[27px] text-[#5B5C63] sm:text-lg sm:leading-7">
                    Offerra saves every job you look at, tailors your CV for each role and preps you for the
                    interview — so you spend less time on admin and more time getting hired.
                </p>
                <div className="flex flex-col items-center gap-3 sm:flex-row">
                    <StartButton />
                    <ChromeButton />
                </div>
                <p className="text-sm leading-5 text-[#73747B]">
                    {freeBeta ? "No credit card needed  ·  " : ""}Works on LinkedIn, Indeed, Greenhouse and 50+ job boards
                </p>
            </div>

            <div data-rise style={{ "--rise-delay": "420ms" } as CSSProperties} className="relative mx-auto mt-14 max-w-[1200px] lg:mt-16">
                <Image
                    src="/landing/hero-dashboard.webp"
                    alt="The Offerra dashboard: total jobs, interviews, response rate and average CV match, with the latest applications"
                    width={2400}
                    height={1280}
                    priority
                    sizes="(max-width: 1232px) calc(100vw - 32px), 1200px"
                    className="h-auto w-full"
                />
            </div>
        </section>
    );
}
