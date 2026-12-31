import type { ReactNode } from "react";
import { cn } from "@/app/lib/utils";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { PillLink } from "./shared";
import { wrap } from "./wrap";

/** Shared layout for the terms and privacy pages. */
export function LegalPage({ title, date, children, cta }: { chip?: string; title: string; date: string; children: ReactNode; cta: { title: string; body: string; href: string; label: string } }) {
    return (
        <div className="min-h-screen bg-white">
            <Navbar />
            <main className={cn(wrap, "grid gap-10 pb-24 pt-[128px] lg:grid-cols-[minmax(0,1fr)_minmax(0,720px)] lg:gap-20 lg:pt-[168px]")}>
                <header data-rise-group className="lg:sticky lg:top-[168px] lg:self-start">
                    <h1 className="font-display text-[44px] font-medium leading-[48px] tracking-[-0.045em] text-ink lg:text-[58px] lg:leading-[62px]">{title}</h1>
                    <p className="mt-4 text-[17px] text-ink-3">{date}</p>
                </header>
                <article>
                    <div className="space-y-12">{children}</div>
                    <div className="mt-16 flex flex-col items-start gap-6 rounded-[26px] bg-soft p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
                        <div>
                            <h2 className="font-display text-[24px] font-medium leading-[30px] tracking-[-0.025em] text-ink">{cta.title}</h2>
                            <p className="mt-1.5 text-[17px] leading-[26px] text-ink-3">{cta.body}</p>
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
            <h2 className="font-display text-[26px] font-medium leading-[33px] tracking-[-0.03em] text-ink">{title}</h2>
            <div className="mt-4 space-y-4 text-[18px] leading-[30px] text-ink-2">{children}</div>
        </section>
    );
}
