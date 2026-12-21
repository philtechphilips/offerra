"use client";

import { useId, useState } from "react";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { cn } from "@/app/lib/utils";
import { useBillingEnabled } from "@/app/lib/useBillingEnabled";
import { PillLink, SectionChip, SectionTitle } from "./shared";

export function FAQ() {
    const billingEnabled = useBillingEnabled();
    const [open, setOpen] = useState(0);
    const baseId = useId();

    const items = [
        {
            q: "How does the browser extension work?",
            a: "Our browser companion detects when you’re on a job posting page (LinkedIn, Indeed and more). With one click, it saves the job details, role description and company info straight to your Offerra dashboard — no manual entry.",
        },
        {
            q: "Is my data secure?",
            a: "Yes. We use industry-standard encryption for your personal data and resumes, and we never sell your data to third parties. Your CV is only used to score matches and write tailored versions — for your eyes only.",
        },
        {
            q: "How many CVs can I optimise?",
            a: billingEnabled
                ? "Each optimisation uses a small number of credits from your plan. Credits never expire, and you can top up whenever you need more."
                : "As many as you like. Every AI tool is unlimited during the beta — no credits, no caps — and we’ll give you plenty of notice before that changes.",
        },
        {
            q: "Can I use Offerra for any role?",
            a: "Yes. Offerra works with any job post you can open in your browser — from tech and design to healthcare and finance — and tailors your CV to the skills each role asks for.",
        },
        {
            q: "Does Gmail sync read all my emails?",
            a: "No. Gmail sync is coming soon, and when it launches it will only look at emails about your job applications — interview invites, follow-ups and rejections — with read-only access you can revoke at any time.",
        },
    ];

    return (
        <section id="faq" className="scroll-mt-20 bg-white px-4 py-20 sm:px-6 lg:py-[120px]">
            <div data-reveal-group className="mx-auto flex max-w-[600px] flex-col items-center gap-5 text-center">
                <SectionChip>FAQ</SectionChip>
                <SectionTitle>Questions, answered.</SectionTitle>
            </div>

            <div className="mx-auto mt-12 max-w-[820px]">
                <ul data-reveal-group className="border-b border-[#E7E7EF]">
                    {items.map((item, i) => {
                        const isOpen = open === i;
                        const panelId = `${baseId}-panel-${i}`;
                        const n = String(i + 1).padStart(2, "0");
                        return (
                            <li key={item.q} className={cn(i > 0 && "border-t border-[#E7E7EF]")}>
                                <h3>
                                    <button
                                        type="button"
                                        aria-expanded={isOpen}
                                        aria-controls={panelId}
                                        onClick={() => setOpen(isOpen ? -1 : i)}
                                        className="group flex w-full items-center gap-5 py-6 text-left"
                                    >
                                        <span className={cn("w-[17px] shrink-0 font-mono text-sm font-medium", isOpen ? "text-brand" : "text-[#8A8B95]")}>
                                            {n}
                                        </span>
                                        <span className="flex-1 text-lg font-medium leading-7 tracking-[-0.01em] text-[#0B0B0D] sm:text-xl">
                                            {item.q}
                                        </span>
                                        <span
                                            className={cn(
                                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors duration-300",
                                                isOpen ? "bg-brand text-white" : "bg-[#F3F3F6] text-[#0B0B0D] group-hover:bg-[#E9E9EF]"
                                            )}
                                        >
                                            {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                                        </span>
                                    </button>
                                </h3>
                                {/* Figma "FAQ / Item": Closed ↔ Open, 0.3s ease-in-out */}
                                <div
                                    id={panelId}
                                    inert={!isOpen}
                                    aria-hidden={!isOpen}
                                    className={cn(
                                        "grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none",
                                        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                                    )}
                                >
                                    <div className="overflow-hidden">
                                        <p className="pb-7 pl-[37px] pr-2 text-base leading-[26px] text-[#55565D] sm:pl-[42px] sm:pr-14">{item.a}</p>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>

                <div data-reveal className="mt-12 flex flex-col gap-4 rounded-[20px] bg-[#F3F4F8] p-5 sm:flex-row sm:items-center sm:gap-4 sm:p-6">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E7E7EF] bg-white">
                        <img src="/logo.png" alt="" className="h-8 w-8 object-contain" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="text-base font-semibold leading-[22px] text-[#0B0B0D]">Still have a question?</div>
                        <div className="text-sm leading-5 text-[#55565D]">Send it our way — a real person on the Offerra team will reply.</div>
                    </div>
                    <PillLink href="/contact" tone="dark" size="sm" iconAfter={ArrowRight} className="h-11 self-start sm:self-auto">
                        Contact support
                    </PillLink>
                </div>
            </div>
        </section>
    );
}
