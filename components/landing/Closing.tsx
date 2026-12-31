"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { ChromeButton, StartButton } from "./shared";
import { wrap } from "./wrap";
import { Signature } from "./Signature";

const STEPS = [
    ["Saved", 96],
    ["Applied", 172],
    ["Interview", 248],
] as const;

/** The steps from the top of the page once more, with the last one left for the reader to sign. */
export function Closing() {
    const ref = useRef<HTMLDivElement>(null);
    const seen = useInView(ref, { once: true, amount: 0.35 });
    const reduced = useReducedMotion();
    const rise = (i: number) => ({
        initial: reduced ? (false as const) : { y: "110%" },
        animate: { y: seen || reduced ? 0 : "110%" },
        transition: { duration: 1, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] as const },
    });
    return (
        <section ref={ref} className="overflow-hidden bg-brand text-white">
            <div className={`${wrap} relative pt-24 lg:min-h-[640px] lg:pt-32`}>
                <div data-reveal className="relative z-10">
                    <h2 className="font-display text-[48px] font-medium leading-[51px] tracking-[-0.045em] sm:text-[68px] sm:leading-[71px] lg:text-[84px] lg:leading-[87px]">
                        Your next offer
                        <br />
                        starts here.
                    </h2>
                    <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                        <StartButton tone="white" />
                        <ChromeButton tone="outline-light" />
                    </div>
                </div>
                <div aria-hidden className="mt-16 flex items-end gap-2.5 sm:gap-4 lg:absolute lg:inset-x-5 lg:bottom-0 lg:mt-0 xl:inset-x-0">
                    {STEPS.map(([name, height], i) => (
                        <motion.div key={name} {...rise(i)} style={{ height }} className="w-9 shrink-0 rounded-t-[14px] bg-white/14 sm:w-auto sm:min-w-0 sm:flex-1 sm:shrink sm:rounded-t-[28px] sm:px-7 sm:pt-6">
                            <span className="hidden truncate font-display text-[21px] font-medium sm:block">{name}</span>
                        </motion.div>
                    ))}
                    <motion.div {...rise(3)} style={{ height: 330 }} className="flex min-w-0 flex-1 flex-col sm:flex-[1.5] rounded-t-[22px] bg-white px-4 pt-4 text-ink sm:rounded-t-[28px] sm:px-7 sm:pt-6">
                        <span className="font-display text-base font-medium sm:text-[21px]">Offer</span>
                        <div className="mb-8 mt-auto">
                            <Signature name="Your name here" play={seen} delay={1} className="text-[40px] text-brand sm:text-[52px] lg:text-[62px]" />
                            <p className="border-t border-line-strong pt-3 text-[15px] text-ink-3 sm:text-[17px]">Sign here</p>
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
}
