import { cn } from "@/app/lib/utils";

const QUOTES = [
    {
        name: "Adaeze Okonkwo",
        role: "Software Engineer",
        text: "I was tracking applications in a spreadsheet before this. Offerra keeps everything in one place and the AI resume tips actually helped me tighten up my CV for each role.",
        tone: "bg-[#EEF1FE] text-[#1B3FC7]",
    },
    {
        name: "Chinaza Eze",
        role: "DevOps Engineer",
        text: "I liked that it auto-fills job details from listings. Saves the copy-paste work and helps me stay on top of where I’ve applied without losing track.",
        tone: "bg-[#FEF3E2] text-[#B45309]",
    },
    {
        name: "Tunde Bakare",
        role: "Product Designer",
        text: "The interview prep section gave me good questions to practise with before my last two interviews. It’s a solid way to organise your prep without overthinking it.",
        tone: "bg-[#E7F6EC] text-[#15803D]",
    },
];

const initials = (name: string) =>
    name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2);

function QuoteCard({ q }: { q: (typeof QUOTES)[number] }) {
    return (
        <figure className="rounded-2xl border border-[#EEEEF3] bg-[#FAFAFC] p-[18px] shadow-[0_1px_2px_rgba(11,11,13,0.03)]">
            <figcaption className="flex items-center gap-3">
                <span className={cn("flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-xs font-semibold", q.tone)}>
                    {initials(q.name)}
                </span>
                <span className="min-w-0">
                    <span className="block truncate text-sm font-medium leading-5 text-[#0B0B0D]">{q.name}</span>
                    <span className="block truncate text-[13px] leading-[18px] text-[#73747B]">{q.role}</span>
                </span>
            </figcaption>
            <blockquote className="mt-3.5 text-[15px] leading-[22px] text-[#3B3A4F]">{q.text}</blockquote>
        </figure>
    );
}

export function Testimonials() {
    // Figma "Testimonials / Wall": seven columns, alternating up and down, one loop every 28s.
    const columns = Array.from({ length: 7 }, (_, c) => {
        const order = [...QUOTES.slice(c % 3), ...QUOTES.slice(0, c % 3)];
        return [...order, ...order];
    });

    return (
        <section aria-labelledby="love-title" className="relative h-[720px] overflow-hidden bg-white sm:h-[880px]">
            {/* The wall of cards is decoration; the quotes are listed once below for screen readers. */}
            <div aria-hidden data-reveal="fade" className="absolute inset-0 flex justify-center gap-4 px-4">
                {columns.map((col, c) => (
                    <div key={c} className={cn("w-[232px] shrink-0", c >= 4 ? "hidden lg:block" : c >= 2 && "hidden sm:block")}>
                        <div className={cn("space-y-4", c % 2 === 0 ? "marquee-up" : "marquee-down")} style={{ animationDuration: "28s", animationDelay: `-${[0, 1.1, 0.4, 1.6, 0.8, 2, 1.2][c]}s` }}>
                            {[...col, ...col].map((q, i) => (
                                <QuoteCard key={i} q={q} />
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* Fade to white towards the middle and the edges */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_95%_26%_at_50%_50%,#FFFFFF_55%,rgba(255,255,255,0.8)_75%,rgba(255,255,255,0)_100%),linear-gradient(to_bottom,#FFFFFF_0%,rgba(255,255,255,0)_14%,rgba(255,255,255,0)_86%,#FFFFFF_100%)] sm:bg-[radial-gradient(ellipse_42%_34%_at_50%_50%,#FFFFFF_45%,rgba(255,255,255,0.75)_70%,rgba(255,255,255,0)_100%),linear-gradient(to_bottom,#FFFFFF_0%,rgba(255,255,255,0)_14%,rgba(255,255,255,0)_86%,#FFFFFF_100%)]"
            />

            <div className="absolute inset-0 flex items-center justify-center px-6">
                <h2
                    id="love-title"
                    data-reveal="scale"
                    className="text-center text-[36px] font-medium leading-[42px] tracking-[-0.03em] sm:text-[52px] sm:leading-[58px]"
                >
                    <span className="text-[#8A8B95]">There’s a reason</span>
                    <br />
                    <span className="text-brand">job seekers love Offerra.</span>
                </h2>
            </div>

            <ul className="sr-only">
                {QUOTES.map((q) => (
                    <li key={q.name}>
                        “{q.text}” — {q.name}, {q.role}
                    </li>
                ))}
            </ul>
        </section>
    );
}
