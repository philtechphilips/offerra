"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { useBillingEnabled } from "@/app/lib/useBillingEnabled";
import { SectionTitle } from "./shared";
import { wrap } from "./wrap";

export function FAQ() {
    const billingEnabled = useBillingEnabled();
    const [open, setOpen] = useState(0);
    const id = useId();
    const items = [
        ["How does the extension work?", "Open a job post on LinkedIn, Indeed, Greenhouse or another board and Offerra shows how well your CV fits. One click saves the title, company and full description to your board, so there’s nothing to copy across."],
        ["Will it make things up on my CV?", "No. Every rewritten line has to come from something already in your CV, and you see it next to the original before it’s used. If the job asks for something you haven’t done, Offerra says so instead of adding it."],
        [
            "How many CVs can I tailor?",
            billingEnabled ? "As many as you have credits for. Each one uses a few, and credits don’t expire." : "As many as you like. Everything is free and unlimited during the beta, and we’ll tell you well before that changes.",
        ],
        ["Who can see my CV?", "You. It’s used to check matches and write the things you ask for, and we don’t sell your data. Your public page stays off until you publish it."],
        ["Does Gmail sync read all my email?", "It isn’t switched on yet. When it is, it will be read-only, it will look for replies about your applications, and you’ll be able to turn it off at any time."],
    ];
    return (
        <section id="faq" className="scroll-mt-16 border-t border-line py-24 lg:py-36">
            <div className={cn(wrap, "grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,720px)] lg:gap-16")}>
                <div data-reveal>
                    <SectionTitle>
                        Questions,
                        <br />
                        answered.
                    </SectionTitle>
                    <p className="mt-6 text-[18px] leading-[28px] text-ink-3">
                        Something else?{" "}
                        <Link href="/contact" className="font-medium text-brand hover:text-brand-deep">
                            Ask us
                        </Link>
                        .
                    </p>
                </div>
                <ul data-reveal className="border-t border-line-strong">
                    {items.map(([q, a], i) => {
                        const on = open === i;
                        return (
                            <li key={q} className="border-b border-line-strong">
                                <h3>
                                    <button type="button" aria-expanded={on} aria-controls={`${id}-${i}`} onClick={() => setOpen(on ? -1 : i)} className="group flex w-full items-center justify-between gap-6 py-6 text-left outline-none focus-visible:ring-4 focus-visible:ring-brand/20 sm:py-7">
                                        <span className="font-display text-[21px] font-medium leading-[28px] tracking-[-0.025em] text-ink transition-colors group-hover:text-brand sm:text-[25px] sm:leading-[32px]">{q}</span>
                                        <Plus className={cn("h-7 w-7 shrink-0 text-brand transition-transform duration-300 ease-out", on && "rotate-45")} strokeWidth={1.8} />
                                    </button>
                                </h3>
                                <div id={`${id}-${i}`} inert={!on} className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none", on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                                    <div className="overflow-hidden">
                                        <p className="max-w-[620px] pb-8 text-[18px] leading-[29px] text-ink-3">{a}</p>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}
