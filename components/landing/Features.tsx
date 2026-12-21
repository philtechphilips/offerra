import Image from "next/image";
import type { CSSProperties } from "react";
import { cn } from "@/app/lib/utils";
import { CheckItem, SectionChip, SectionTitle } from "./shared";

type Card = {
    id: string;
    n: string;
    tab: string;
    title: [string, string];
    body: string;
    checks: string[];
    stat: string;
    statCaption: string;
    image: string;
    alt: string;
    colors: {
        bg: string;
        title: string;
        body: string;
        check: string;
        circle: string;
        tick: string;
        stat: string;
        tabNumber: string;
        tabLabel: string;
    };
};

const CARDS: Card[] = [
    {
        id: "extension",
        n: "01",
        tab: "Capture",
        title: ["Captures jobs", "while you browse."],
        body: "Open any job post and Offerra is already there — it reads the role, scores your CV and fills the application.",
        checks: ["LinkedIn, Indeed and 50+ job boards", "Fills application forms from your profile", "Shows your CV match before you apply"],
        stat: "50+",
        statCaption: "job boards and ATS platforms supported",
        image: "/landing/capture.webp",
        alt: "The Offerra extension beside a Greenhouse job post: a 92% CV match, matched skills and a Fill application button",
        colors: {
            bg: "#FFFFFF",
            title: "#0B0B0D",
            body: "#55565D",
            check: "#0B0B0D",
            circle: "#EEF1FE",
            tick: "#2350F0",
            stat: "#2350F0",
            tabNumber: "#2350F0",
            tabLabel: "#0B0B0D",
        },
    },
    {
        id: "track",
        n: "02",
        tab: "Track",
        title: ["Every application,", "filed for you."],
        body: "Each role, stage and next step on one board — with nudges when it’s time to follow up.",
        checks: ["Board and list views", "Drag a role to move its stage", "Reminders when it’s time to follow up"],
        stat: "24",
        statCaption: "jobs tracked — and not one spreadsheet",
        image: "/landing/track.webp",
        alt: "A job board with Tracking, Applied and Interview columns, each role showing its CV match and next step",
        colors: {
            bg: "#E8ECFD",
            title: "#0B0B0D",
            body: "#4A4C5C",
            check: "#0B0B0D",
            circle: "#FFFFFF",
            tick: "#1B3FC7",
            stat: "#1B3FC7",
            tabNumber: "#1B3FC7",
            tabLabel: "#1B3FC7",
        },
    },
    {
        id: "tailor",
        n: "03",
        tab: "Tailor",
        title: ["A CV that fits", "every job post."],
        body: "Paste the description and Offerra rewrites your CV around what this recruiter is looking for.",
        checks: ["Missing keywords added", "Weak lines rewritten with impact", "Download as PDF or Word"],
        stat: "62% → 94%",
        statCaption: "CV match for Paystack · Senior Backend Engineer",
        image: "/landing/tailor.webp",
        alt: "An optimisation result: keyword coverage up from 62% to 94%, keywords added and suggested rewrites",
        colors: {
            bg: "#2350F0",
            title: "#FFFFFF",
            body: "#DCE4FF",
            check: "#FFFFFF",
            circle: "#FFFFFF",
            tick: "#2350F0",
            stat: "#FFFFFF",
            tabNumber: "#FFFFFF",
            tabLabel: "#FFFFFF",
        },
    },
    {
        id: "write",
        n: "04",
        tab: "Write",
        title: ["Letters that", "sound like you."],
        body: "Cover letters and proposals built from your real work history and matched to the company’s tone.",
        checks: ["Professional, conversational or executive", "Proposals for Upwork, referrals and outreach", "Copy or export as PDF"],
        stat: "< 10s",
        statCaption: "from job post to a ready-to-send draft",
        image: "/landing/write.webp",
        alt: "A cover letter drafted in 8 seconds, with Copy and Export PDF buttons",
        colors: {
            bg: "#1A2E9E",
            title: "#FFFFFF",
            body: "#CDD7FF",
            check: "#FFFFFF",
            circle: "#FFFFFF",
            tick: "#1A2E9E",
            stat: "#AFC2FF",
            tabNumber: "#AFC2FF",
            tabLabel: "#FFFFFF",
        },
    },
    {
        id: "prepare",
        n: "05",
        tab: "Prepare",
        title: ["Walk into the room", "already rehearsed."],
        body: "Questions this company is likely to ask, with STAR answers drafted from your own experience.",
        checks: ["Technical, behavioural and curveballs", "Practise out loud against a timer", "Linked to each interview on your board"],
        stat: "18",
        statCaption: "predicted questions for this role",
        image: "/landing/prepare.webp",
        alt: "An interview playbook with a technical question answered as Situation, Task, Action and Result",
        colors: {
            bg: "#17171F",
            title: "#FFFFFF",
            body: "#B8B8C6",
            check: "#FFFFFF",
            circle: "#8FA8FF",
            tick: "#17171F",
            stat: "#8FA8FF",
            tabNumber: "#8FA8FF",
            tabLabel: "#FFFFFF",
        },
    },
];

export function Features() {
    return (
        <>
            <section id="features" className="scroll-mt-20 bg-[#F7F7FA] px-4 pb-14 pt-10 sm:px-6">
                <div data-reveal-group className="mx-auto flex max-w-[600px] flex-col items-center gap-5 text-center">
                    <SectionChip>Features</SectionChip>
                    <SectionTitle>
                        Everything you need, from <br className="hidden sm:block" />
                        first click to signed offer.
                    </SectionTitle>
                    <p className="max-w-[560px] text-[17px] leading-[27px] text-[#5B5C63] sm:text-lg sm:leading-7">
                        One calm workspace replaces the spreadsheet, the docs folder and the guesswork — and does the
                        heavy lifting for you.
                    </p>
                </div>
            </section>

            {/* The cards sit on the page grey, as in Figma: card 01 is white and needs it to read as a card. */}
            <div className="bg-[#F7F7FA] px-4 pb-24 pt-12 sm:px-6 lg:pb-32 lg:pt-[104px]">
                <div className="mx-auto max-w-[1200px] space-y-16 lg:space-y-[104px]">
                    {CARDS.map((card, i) => (
                        <FeatureCard key={card.id} card={card} index={i} />
                    ))}
                </div>
            </div>
        </>
    );
}

function FeatureCard({ card, index }: { card: Card; index: number }) {
    const c = card.colors;
    const style = {
        "--stack-top": `${96 + index * 14}px`,
        "--tab-left": `${index * 242}px`,
    } as CSSProperties;

    return (
        <article id={card.id} aria-labelledby={`${card.id}-title`} className="stack-card scroll-mt-24 pt-[44px]" style={style}>
            <div data-reveal className="relative">
                {/* Folder tab */}
                <div
                    className="absolute -top-[44px] left-0 flex h-[58px] w-[212px] items-start gap-2.5 rounded-t-[18px] px-[22px] pt-[13px] lg:left-[var(--tab-left)]"
                    style={{ background: c.bg }}
                >
                    <span className="font-mono text-sm font-medium leading-5" style={{ color: c.tabNumber }}>
                        {card.n}
                    </span>
                    <span className="text-base font-medium leading-5" style={{ color: c.tabLabel }}>
                        {card.tab}
                    </span>
                </div>

                <div
                    className={cn(
                        "relative flex flex-col overflow-hidden rounded-[28px] lg:h-[600px] lg:flex-row",
                        index === 0 && "rounded-tl-none"
                    )}
                    style={{ background: c.bg }}
                >
                    <div className="flex flex-col justify-between gap-10 px-6 pb-8 pt-8 sm:px-10 lg:w-[480px] lg:shrink-0 lg:pb-[52px] lg:pl-14 lg:pr-12 lg:pt-14">
                        <div className="space-y-5">
                            <h3
                                id={`${card.id}-title`}
                                className="text-[34px] font-medium leading-[40px] tracking-[-0.03em] lg:text-[44px] lg:leading-[50px]"
                                style={{ color: c.title }}
                            >
                                {card.title[0]}
                                <br />
                                {card.title[1]}
                            </h3>
                            <p className="text-[17px] leading-[27px]" style={{ color: c.body }}>
                                {card.body}
                            </p>
                            <ul className="space-y-2.5 pt-1.5 text-[15px] leading-[22px]" style={{ color: c.check }}>
                                {card.checks.map((item) => (
                                    <CheckItem key={item} circle={c.circle} tick={c.tick}>
                                        {item}
                                    </CheckItem>
                                ))}
                            </ul>
                        </div>
                        <div className="space-y-1">
                            <div className="text-[44px] font-medium leading-[48px] tracking-[-0.04em] lg:text-[56px] lg:leading-[60px]" style={{ color: c.stat }}>
                                {card.stat}
                            </div>
                            <div className="text-sm leading-5" style={{ color: c.body }}>
                                {card.statCaption}
                            </div>
                        </div>
                    </div>

                    <div className="relative min-w-0 flex-1 pl-6 pt-0 sm:pl-10 lg:pl-0 lg:pt-10">
                        <Image
                            src={card.image}
                            alt={card.alt}
                            width={1440}
                            height={1120}
                            sizes="(max-width: 1024px) 100vw, 720px"
                            className="h-auto w-full lg:absolute lg:bottom-0 lg:right-0 lg:h-[560px] lg:w-[720px] lg:object-cover lg:object-left-top"
                        />
                    </div>
                </div>
            </div>
        </article>
    );
}
