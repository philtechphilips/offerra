"use client";

import { useState } from "react";
import { cn } from "@/app/lib/utils";
import { SectionTitle } from "./shared";
import { wrap } from "./wrap";

const QUOTES = [
    {
        name: "Adaeze Okonkwo",
        role: "Software Engineer",
        text: "I was tracking applications in a spreadsheet before this. Offerra keeps everything in one place and the AI resume tips actually helped me tighten up my CV for each role.",
    },
    {
        name: "Chinaza Eze",
        role: "DevOps Engineer",
        text: "I liked that it auto-fills job details from listings. Saves the copy-paste work and helps me stay on top of where I’ve applied without losing track.",
    },
    {
        name: "Tunde Bakare",
        role: "Product Designer",
        text: "The interview prep section gave me good questions to practise with before my last two interviews. It’s a solid way to organise your prep without overthinking it.",
    },
];

/** Three people, in their own words. The one you point at comes forward. */
export function Testimonials() {
    const [focus, setFocus] = useState(0);
    return (
        <section className="bg-brand-50 py-24 lg:py-36">
            <div className={wrap}>
                <div data-reveal>
                    <SectionTitle>In their words.</SectionTitle>
                </div>
                <div className="mt-12 divide-y divide-brand-200 border-y border-brand-200 lg:mt-16">
                    {QUOTES.map((q, i) => (
                        <figure key={q.name} data-reveal="fade" onMouseEnter={() => setFocus(i)} className="grid gap-5 py-9 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-20 lg:py-12">
                            <figcaption className={cn("transition-opacity duration-300 lg:pt-1.5", focus !== i && "lg:opacity-55")}>
                                <p className="text-[18px] font-medium leading-6 text-ink">{q.name}</p>
                                <p className="mt-0.5 text-[17px] text-ink-3">{q.role}</p>
                            </figcaption>
                            <blockquote className={cn("font-display text-[24px] font-medium leading-[33px] tracking-[-0.025em] text-ink transition-opacity duration-300 lg:text-[32px] lg:leading-[43px]", focus !== i && "lg:opacity-55")}>{q.text}</blockquote>
                        </figure>
                    ))}
                </div>
            </div>
        </section>
    );
}
