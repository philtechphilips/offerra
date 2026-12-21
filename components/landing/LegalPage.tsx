import type { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { PillLink, SectionChip } from "./shared";

/** Shared layout for the Terms and Privacy pages. */
export function LegalPage({
    chip,
    title,
    date,
    children,
    cta,
}: {
    chip: string;
    title: string;
    date: string;
    children: ReactNode;
    cta: { title: string; body: string; href: string; label: string };
}) {
    return (
        <div className="min-h-screen bg-white">
            <Navbar />

            <main>
                <header className="relative overflow-hidden bg-[#F7F7FA] px-4 pb-14 pt-32 sm:px-6 sm:pb-16 sm:pt-[160px]">
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#EBEBF1_1px,transparent_1px),linear-gradient(to_bottom,#EBEBF1_1px,transparent_1px)] bg-[size:64px_64px] bg-[position:center_top] [mask-image:radial-gradient(ellipse_55%_70%_at_50%_40%,#000_30%,transparent_85%)]"
                    />
                    <div data-rise-group className="relative mx-auto max-w-[760px]">
                        <SectionChip>{chip}</SectionChip>
                        <h1 className="mt-6 text-[40px] font-medium leading-[44px] tracking-[-0.035em] text-[#0B0B0D] sm:text-[56px] sm:leading-[60px]">
                            {title}
                        </h1>
                        <p className="mt-5 text-[15px] leading-[22px] text-[#73747B]">{date}</p>
                    </div>
                </header>

                <article className="px-4 py-14 sm:px-6 sm:py-20">
                    <div data-reveal-group className="mx-auto max-w-[760px] space-y-12">{children}</div>

                    <div data-reveal className="mx-auto mt-16 flex max-w-[760px] flex-col items-start gap-5 rounded-2xl border border-line bg-[#F7F7FA] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                        <div>
                            <h2 className="text-xl font-medium leading-7 tracking-[-0.02em] text-[#0B0B0D]">{cta.title}</h2>
                            <p className="mt-1 text-[15px] leading-[22px] text-[#5B5C63]">{cta.body}</p>
                        </div>
                        <PillLink href={cta.href} size="sm">
                            {cta.label}
                        </PillLink>
                    </div>
                </article>
            </main>

            <Footer />
        </div>
    );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section>
            <h2 className="text-2xl font-medium leading-8 tracking-[-0.025em] text-[#0B0B0D]">{title}</h2>
            <div className="mt-4 space-y-4 text-[17px] leading-7 text-[#5B5C63]">{children}</div>
        </section>
    );
}
