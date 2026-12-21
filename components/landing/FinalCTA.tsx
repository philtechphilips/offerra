"use client";

import { useBillingEnabled } from "@/app/lib/useBillingEnabled";
import { ChromeButton, StartButton } from "./shared";

export function FinalCTA() {
    const billingEnabled = useBillingEnabled();

    return (
        <section className="bg-white px-4 pb-20 pt-6 sm:px-6 lg:pb-[120px]">
            <div data-reveal="scale" className="relative mx-auto max-w-[1200px] overflow-hidden rounded-[28px] bg-brand px-7 py-14 sm:px-[72px] sm:py-[76px]">
                {/* Concentric rings, mirrored on both sides so the centred copy sits balanced between them */}
                {["-left-[180px]", "-right-[180px]"].map((side) => (
                    <div key={side} aria-hidden className={`pointer-events-none absolute top-1/2 hidden -translate-y-1/2 md:block ${side}`}>
                        <div className="relative h-[620px] w-[620px]">
                            <span className="absolute inset-0 rounded-full border border-white/15" />
                            <span className="absolute inset-[100px] rounded-full border border-white/15" />
                            <span className="absolute inset-[200px] rounded-full border border-white/15" />
                        </div>
                    </div>
                ))}

                <div data-reveal-group className="relative mx-auto flex max-w-[560px] flex-col items-center text-center">
                    <h2 className="text-[40px] font-medium leading-[44px] tracking-[-0.035em] text-white sm:text-[60px] sm:leading-[64px]">
                        Your next offer
                        <br />
                        starts here.
                    </h2>
                    <p className="mt-6 text-lg leading-7 text-white/85">
                        {billingEnabled ? "Start tracking your jobs today." : "Start tracking your jobs for free. No credit card needed."}
                    </p>
                    <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                        <StartButton tone="white" />
                        <ChromeButton tone="outline-light" />
                    </div>
                </div>
            </div>
        </section>
    );
}
