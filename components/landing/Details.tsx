"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { Check, Mail } from "lucide-react";
import { CompanyTile } from "./bits";
import { SectionTitle, useStepLoop } from "./shared";
import { wrap } from "./wrap";
import { Signature } from "./Signature";

/** The smaller tools, three across. */
export function Details() {
    return (
        <section className="py-24 lg:py-36">
            <div className={wrap}>
                <div data-reveal>
                    <SectionTitle>
                        The small things that
                        <br />
                        used to eat your evenings.
                    </SectionTitle>
                </div>
                <div className="mt-14 grid gap-14 lg:mt-20 lg:grid-cols-3 lg:gap-10 xl:gap-14">
                    <Item title="Sign it without a printer" body="Upload the offer letter, let Offerra fill in what it knows, then sign. The other side can sign from a link.">
                        <SignDemo />
                    </Item>
                    <Item title="See what’s actually working" body="How many applications got a reply, week by week, so you know when to change something.">
                        <ReplyDemo />
                    </Item>
                    <Item title="Your inbox, read for you" soon body="Gmail sync will spot replies and invites, and move the job across by itself.">
                        <MailDemo />
                    </Item>
                </div>
            </div>
        </section>
    );
}

function Item({ title, body, soon, children }: { title: string; body: string; soon?: boolean; children: React.ReactNode }) {
    return (
        <article data-reveal className="flex flex-col">
            <div aria-hidden className="flex h-[250px] flex-col justify-center rounded-[26px] bg-soft p-7">
                {children}
            </div>
            <h3 className="mt-7 font-display text-[25px] font-medium leading-[31px] tracking-[-0.03em] text-ink">{title}</h3>
            <p className="mt-2.5 text-[17px] leading-[27px] text-ink-3">{body}</p>
            {soon && <p className="mt-4 self-start rounded-lg bg-warn-bg px-2.5 py-1 text-[15px] font-medium text-warn">Coming soon</p>}
        </article>
    );
}

function SignDemo() {
    const ref = useRef<HTMLDivElement>(null);
    const step = useStepLoop(ref, [900, 2600, 3200], 2);
    return (
        <div ref={ref} className="rounded-[18px] bg-white p-6">
            <p className="text-base text-ink-3">Signature</p>
            <Signature name="Tolu Adeyemi" play={step > 0} className="mt-1 text-[56px] text-brand" />
            <div className="flex items-center justify-between border-t border-line-strong pt-3.5">
                <span className="text-base text-ink-3">30 December</span>
                <motion.span animate={{ opacity: step === 2 ? 1 : 0, scale: step === 2 ? 1 : 0.8 }} className="inline-flex items-center gap-1.5 text-base font-medium text-ok">
                    <Check className="h-[18px] w-[18px]" strokeWidth={2.6} />
                    Signed
                </motion.span>
            </div>
        </div>
    );
}

const WEEKS = [18, 22, 20, 27, 26, 31, 34];

function ReplyDemo() {
    const ref = useRef<HTMLDivElement>(null);
    const seen = useInView(ref, { once: true, amount: 0.5 });
    const reduced = useReducedMotion();
    return (
        <div ref={ref}>
            <div className="flex items-end justify-between">
                <p className="font-display text-[52px] font-medium leading-none tracking-[-0.045em] text-ink">34%</p>
                <p className="pb-1.5 text-base font-medium text-ok">Up 8 points</p>
            </div>
            <p className="mt-1.5 text-base text-ink-3">got a reply</p>
            <div className="mt-5 flex h-[88px] items-end gap-2">
                {WEEKS.map((v, i) => (
                    <motion.span key={i} initial={reduced ? false : { height: "6%" }} animate={{ height: seen || reduced ? `${(v / 34) * 100}%` : "6%" }} transition={{ duration: 0.8, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }} className={`flex-1 rounded-lg ${i === WEEKS.length - 1 ? "bg-brand" : "bg-brand-200"}`} />
                ))}
            </div>
        </div>
    );
}

function MailDemo() {
    const ref = useRef<HTMLDivElement>(null);
    const step = useStepLoop(ref, [1200, 1600, 3600], 2);
    return (
        <div ref={ref} className="space-y-3">
            <motion.div animate={{ y: step === 0 ? 14 : 0, opacity: step === 0 ? 0 : 1 }} transition={{ duration: 0.5 }} className="flex items-start gap-3.5 rounded-[18px] bg-white p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand">
                    <Mail className="h-5 w-5" />
                </span>
                <span>
                    <span className="block text-base font-medium leading-6 text-ink">Talent team, Andela</span>
                    <span className="block text-[15px] leading-[22px] text-ink-3">We’d like to invite you to a first conversation.</span>
                </span>
            </motion.div>
            <motion.div animate={{ y: step === 2 ? 0 : 14, opacity: step === 2 ? 1 : 0 }} transition={{ duration: 0.5 }} className="flex items-center gap-3.5 rounded-[18px] bg-brand p-4 text-white">
                <CompanyTile name="Andela" size={40} />
                <span className="text-base font-medium">Moved to Interview</span>
            </motion.div>
        </div>
    );
}
