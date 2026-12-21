"use client";

import { useEffect, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
    MapPin, Linkedin, Github, Twitter, Globe, Briefcase, GraduationCap, Code2,
    Loader2, FolderOpen, ExternalLink, Link2, User, Cpu, ArrowUpRight,
} from "lucide-react";
import { cn } from "@/app/lib/utils";
import { apiAbsoluteUrl } from "@/app/lib/apiOrigin";
import { Button, Chip, CompanyMark, initials } from "@/components/dashboard/ui";
import { Logo } from "@/components/dashboard/Sidebar";

interface PublicProfile {
    user: {
        name: string;
        username: string;
        professional_headline: string | null;
        location: string | null;
        linkedin_url: string | null;
        github_url: string | null;
        twitter_url: string | null;
        portfolio_url: string | null;
        profile_theme: 'modern' | 'minimalist' | 'bento';
    };
    cv: {
        summary: string | null;
        skills: string[];
        work_experience: any[];
        education: any[];
        projects: any[];
        certifications: any[];
    };
    tech_stack: string[];
}

type Icon = ComponentType<{ className?: string }>;

const focusRing = "outline-none focus-visible:ring-4 focus-visible:ring-brand/15";

/** Rises in once as it scrolls into view, like the rest of the site. */
const fadeUp = (delay = 0) => ({
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -8% 0px" },
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const, delay },
});

function toHref(href: string) {
    return href.startsWith('http') ? href : `https://${href}`;
}

type Social = { key: string; label: string; href: string; icon: Icon };

/** The person's links, in a fixed order, skipping any they haven't filled in. */
function socialsOf(user: PublicProfile["user"]): Social[] {
    const all: { key: string; label: string; url: string | null; icon: Icon }[] = [
        { key: "linkedin", label: "LinkedIn", url: user.linkedin_url, icon: Linkedin },
        { key: "github", label: "GitHub", url: user.github_url, icon: Github },
        { key: "twitter", label: "X", url: user.twitter_url, icon: Twitter },
        { key: "portfolio", label: "Portfolio", url: user.portfolio_url, icon: Link2 },
    ];
    return all.filter((s) => s.url).map((s) => ({ key: s.key, label: s.label, icon: s.icon, href: toHref(s.url as string) }));
}

/** A job's heading lines: falls back to the company when the title is missing, never to made-up text. */
function jobLines(job: { title?: string | null; company?: string | null } | null | undefined) {
    const title = job?.title || job?.company || "Role";
    const company = job?.title ? job?.company : null;
    return { title, company };
}

function Avatar({ name, className }: { name: string; className?: string }) {
    return (
        <div aria-hidden className={cn("flex shrink-0 items-center justify-center bg-brand font-semibold text-white", className)}>
            {initials(name)}
        </div>
    );
}

function PoweredBy({ className }: { className?: string }) {
    return (
        <footer className={cn("flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2 text-[13px] leading-[18px] text-ink-4", className)}>
            <span>Portfolio powered by</span>
            <Logo href="/" className={cn("rounded-lg", focusRing)} />
        </footer>
    );
}

// ===============================================
// MODERN THEME — header band, main column and a sidebar
// ===============================================
function ModernCard({ icon: Icon, title, delay, children }: { icon: Icon; title: string; delay: number; children: ReactNode }) {
    return (
        <motion.section {...fadeUp(delay)} className="rounded-2xl border border-line bg-white p-5 sm:p-6">
            <h2 className="flex items-center gap-2.5 text-base font-semibold leading-[22px] tracking-[-0.01em] text-ink">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand">
                    <Icon className="h-3.5 w-3.5" />
                </span>
                {title}
            </h2>
            <div className="mt-4">{children}</div>
        </motion.section>
    );
}

const ModernLayout = ({ profile }: { profile: PublicProfile }) => {
    const { user, cv } = profile;
    const socials = socialsOf(user);
    const hasMain = Boolean(cv.summary) || cv.work_experience.length > 0;
    const hasAside = cv.skills.length > 0 || cv.education.length > 0 || cv.projects.length > 0;

    return (
        <div className="min-h-screen bg-canvas">
            <header className="border-b border-line bg-white">
                <div className="mx-auto max-w-[1040px] px-4 py-10 sm:px-8 sm:py-14">
                    <motion.div {...fadeUp()} className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                        <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center">
                            <Avatar name={user.name} className="h-[72px] w-[72px] rounded-2xl text-2xl sm:h-20 sm:w-20" />
                            <div className="min-w-0 space-y-1.5">
                                <h1 className="text-[28px] font-medium leading-[34px] tracking-[-0.025em] text-ink sm:text-[32px] sm:leading-[38px]">
                                    {user.name}
                                </h1>
                                {user.professional_headline && (
                                    <p className="text-[15px] leading-[22px] text-ink-3">{user.professional_headline}</p>
                                )}
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1.5">
                                    {user.location && (
                                        <span className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] text-ink-3">
                                            <MapPin className="h-3.5 w-3.5 text-ink-4" />
                                            {user.location}
                                        </span>
                                    )}
                                    <Chip tone="green" dot>Open to opportunities</Chip>
                                </div>
                            </div>
                        </div>
                        {socials.length > 0 && (
                            <nav aria-label={`${user.name}'s links`} className="flex shrink-0 flex-wrap gap-2">
                                {socials.map((s) => (
                                    <a
                                        key={s.key}
                                        href={s.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cn(
                                            "inline-flex h-9 items-center gap-2 rounded-[10px] border border-line-strong bg-white px-3.5 text-[13px] font-medium text-ink transition-colors hover:bg-soft",
                                            focusRing
                                        )}
                                    >
                                        <s.icon className="h-3.5 w-3.5 text-ink-3" />
                                        {s.label}
                                    </a>
                                ))}
                            </nav>
                        )}
                    </motion.div>
                </div>
            </header>

            <main className="mx-auto max-w-[1040px] px-4 py-8 sm:px-8 sm:py-10">
                <div className={cn("grid grid-cols-1 items-start gap-4 lg:gap-5", hasMain && hasAside && "lg:grid-cols-[minmax(0,1fr)_340px]")}>
                    {hasMain && (
                        <div className="min-w-0 space-y-4 lg:space-y-5">
                            {cv.summary && (
                                <ModernCard icon={User} title="About" delay={0.1}>
                                    <p className="text-[15px] leading-6 text-ink-2">{cv.summary}</p>
                                </ModernCard>
                            )}
                            {cv.work_experience.length > 0 && (
                                <ModernCard icon={Briefcase} title="Work experience" delay={0.15}>
                                    <ol>
                                        {cv.work_experience.map((job, i) => {
                                            const { title, company } = jobLines(job);
                                            const last = i === cv.work_experience.length - 1;
                                            return (
                                                <li key={i} className={cn("relative pl-6", !last && "pb-6")}>
                                                    {!last && <span aria-hidden className="absolute bottom-0 left-[4px] top-4 w-px bg-line" />}
                                                    <span aria-hidden className="absolute left-0 top-[5px] h-[9px] w-[9px] rounded-full border-2 border-brand bg-white" />
                                                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
                                                        <div className="min-w-0">
                                                            <h3 className="text-[15px] font-semibold leading-5 text-ink">{title}</h3>
                                                            {company && <p className="mt-0.5 text-[13px] font-medium leading-[18px] text-brand-deep">{company}</p>}
                                                        </div>
                                                        {job.duration && (
                                                            <span className="shrink-0 rounded-full bg-soft px-2.5 py-1 font-mono text-xs leading-4 text-ink-3">
                                                                {job.duration}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {job.description && (
                                                        <p className="mt-2 line-clamp-3 text-sm leading-[21px] text-ink-3">{job.description}</p>
                                                    )}
                                                </li>
                                            );
                                        })}
                                    </ol>
                                </ModernCard>
                            )}
                        </div>
                    )}

                    {hasAside && (
                        <div className="min-w-0 space-y-4 lg:space-y-5">
                            {cv.skills.length > 0 && (
                                <ModernCard icon={Code2} title="Skills" delay={0.2}>
                                    <ul className="flex flex-wrap gap-1.5">
                                        {cv.skills.map((skill, i) => (
                                            <li key={i}>
                                                <Chip tone="gray" size="md">{skill}</Chip>
                                            </li>
                                        ))}
                                    </ul>
                                </ModernCard>
                            )}
                            {cv.education.length > 0 && (
                                <ModernCard icon={GraduationCap} title="Education" delay={0.25}>
                                    <ul className="space-y-2">
                                        {cv.education.map((edu, i) => (
                                            <li key={i} className="rounded-xl bg-soft px-3.5 py-3">
                                                <p className="text-sm font-semibold leading-5 text-ink">{edu.degree || edu.institution || "Degree"}</p>
                                                {edu.degree && edu.institution && (
                                                    <p className="mt-0.5 text-[13px] leading-[18px] text-ink-3">{edu.institution}</p>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </ModernCard>
                            )}
                            {cv.projects.length > 0 && (
                                <ModernCard icon={FolderOpen} title="Projects" delay={0.3}>
                                    <ul className="space-y-2">
                                        {cv.projects.map((proj, i) => (
                                            <li key={i} className="rounded-xl bg-soft px-3.5 py-3">
                                                <div className="flex items-start justify-between gap-2">
                                                    <p className="text-sm font-semibold leading-5 text-ink">{proj.name || "Project"}</p>
                                                    {proj.url && (
                                                        <a
                                                            href={toHref(proj.url)}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            aria-label={`Open ${proj.name || "project"}`}
                                                            className={cn("-m-1 shrink-0 rounded-md p-1 text-ink-4 transition-colors hover:text-brand", focusRing)}
                                                        >
                                                            <ExternalLink className="h-3.5 w-3.5" />
                                                        </a>
                                                    )}
                                                </div>
                                                {proj.description && (
                                                    <p className="mt-1 line-clamp-2 text-[13px] leading-[18px] text-ink-3">{proj.description}</p>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </ModernCard>
                            )}
                        </div>
                    )}
                </div>
            </main>

            <PoweredBy className="px-4 pb-12 pt-6" />
        </div>
    );
};

// ===============================================
// MINIMAL THEME — a calm, single reading column
// ===============================================
function MinimalSection({ label, children }: { label: string; children: ReactNode }) {
    return (
        <section data-reveal className="grid gap-4 border-t border-line py-10 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-8">
            <h2 className="font-mono text-xs font-medium uppercase leading-[26px] tracking-[0.06em] text-ink-4">{label}</h2>
            <div className="min-w-0">{children}</div>
        </section>
    );
}

const MinimalistLayout = ({ profile }: { profile: PublicProfile }) => {
    const { user, cv } = profile;
    const socials = socialsOf(user);

    return (
        <div className="min-h-screen bg-white text-ink selection:bg-brand-100">
            <div className="mx-auto max-w-[680px] px-6 py-16 sm:py-28">
                <motion.header {...fadeUp()}>
                    <h1 className="text-[32px] font-medium leading-[38px] tracking-[-0.025em] text-ink">{user.name}</h1>
                    {user.professional_headline && (
                        <p className="mt-2 text-[17px] leading-[26px] text-ink-3">{user.professional_headline}</p>
                    )}
                    {user.location && (
                        <p className="mt-4 inline-flex items-center gap-1.5 text-sm leading-5 text-ink-4">
                            <MapPin className="h-3.5 w-3.5" />
                            {user.location}
                        </p>
                    )}
                    {socials.length > 0 && (
                        <nav aria-label={`${user.name}'s links`} className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
                            {socials.map((s) => (
                                <a
                                    key={s.key}
                                    href={s.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={cn(
                                        "group inline-flex items-center gap-1.5 rounded-md text-[15px] leading-6 text-ink-2 transition-colors hover:text-ink",
                                        focusRing
                                    )}
                                >
                                    <s.icon className="h-4 w-4 text-ink-4 transition-colors group-hover:text-ink" />
                                    <span className="underline decoration-line-strong underline-offset-4 transition-colors group-hover:decoration-ink">
                                        {s.label}
                                    </span>
                                </a>
                            ))}
                        </nav>
                    )}
                </motion.header>

                <motion.main {...fadeUp(0.1)} className="mt-14 sm:mt-20">
                    {cv.summary && (
                        <MinimalSection label="About">
                            <p className="text-[17px] leading-[28px] text-ink-2">{cv.summary}</p>
                        </MinimalSection>
                    )}

                    {cv.work_experience.length > 0 && (
                        <MinimalSection label="Experience">
                            <ol className="space-y-9">
                                {cv.work_experience.map((job, i) => {
                                    const { title, company } = jobLines(job);
                                    return (
                                        <li key={i}>
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                                                <h3 className="text-[17px] font-semibold leading-[26px] text-ink">{title}</h3>
                                                {job.duration && <span className="font-mono text-xs leading-4 text-ink-4">{job.duration}</span>}
                                            </div>
                                            {company && <p className="text-[15px] leading-6 text-ink-3">{company}</p>}
                                            {job.description && (
                                                <p className="mt-3 whitespace-pre-line text-[15px] leading-[26px] text-ink-2">{job.description}</p>
                                            )}
                                        </li>
                                    );
                                })}
                            </ol>
                        </MinimalSection>
                    )}

                    {cv.skills.length > 0 && (
                        <MinimalSection label="Skills">
                            <ul className="flex flex-wrap gap-y-1 text-[15px] leading-[26px] text-ink-2">
                                {cv.skills.map((skill, i) => (
                                    <li key={i}>
                                        {skill}
                                        {i < cv.skills.length - 1 && (
                                            <span aria-hidden className="mx-2.5 text-line-strong">·</span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </MinimalSection>
                    )}
                </motion.main>

                <PoweredBy className="border-t border-line pt-10" />
            </div>
        </div>
    );
};

// ===============================================
// BENTO THEME — a grid of cards
// ===============================================
const BentoLayout = ({ profile }: { profile: PublicProfile }) => {
    const { user, cv, tech_stack } = profile;
    const socials = socialsOf(user);
    const usesTechStack = tech_stack.length > 0;
    const stack = usesTechStack ? tech_stack : cv.skills;
    const card = "rounded-[20px] border border-line bg-white";

    return (
        <div className="min-h-screen bg-canvas px-4 py-6 selection:bg-brand-100 sm:px-6 sm:py-10 lg:py-14">
            <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
                {/* Hero */}
                <motion.section
                    {...fadeUp()}
                    className={cn(
                        card,
                        "relative flex flex-col justify-between gap-10 overflow-hidden p-6 sm:p-8 md:col-span-2",
                        socials.length > 0 ? "lg:col-span-8" : "lg:col-span-12"
                    )}
                >
                    <div aria-hidden className="pointer-events-none absolute -bottom-[170px] -right-[90px] hidden sm:block">
                        <div className="relative h-[300px] w-[300px]">
                            <span className="absolute inset-0 rounded-full border border-brand-100" />
                            <span className="absolute inset-[50px] rounded-full border border-brand-100" />
                            <span className="absolute inset-[100px] rounded-full bg-brand-50" />
                        </div>
                    </div>
                    <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
                        <Avatar name={user.name} className="h-20 w-20 rounded-[20px] text-[26px] sm:h-24 sm:w-24 sm:text-3xl" />
                        <div className="min-w-0">
                            <h1 className="text-[36px] font-medium leading-[40px] tracking-[-0.035em] text-ink sm:text-[48px] sm:leading-[52px]">
                                {user.name}
                            </h1>
                            {user.professional_headline && (
                                <p className="mt-2 text-base leading-6 text-ink-3 sm:text-[17px] sm:leading-[26px]">{user.professional_headline}</p>
                            )}
                        </div>
                    </div>
                    <div className="relative flex flex-wrap gap-2">
                        {user.location && <Chip tone="gray" size="md" icon={MapPin}>{user.location}</Chip>}
                        <Chip tone="green" size="md" dot>Open to hire</Chip>
                    </div>
                </motion.section>

                {/* Links */}
                {socials.length > 0 && (
                    <motion.section
                        {...fadeUp(0.05)}
                        className="flex flex-col justify-between gap-8 rounded-[20px] bg-night p-6 text-white sm:p-7 md:col-span-2 lg:col-span-4"
                    >
                        <h2 className="text-base font-semibold leading-[22px]">Reach out</h2>
                        <ul className="space-y-2">
                            {socials.map((s) => (
                                <li key={s.key}>
                                    <a
                                        href={s.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cn(
                                            "group flex h-12 items-center justify-between gap-3 rounded-xl px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-4 focus-visible:ring-white/25",
                                            s.key === "portfolio" ? "bg-brand hover:bg-brand-deep" : "bg-white/[0.07] hover:bg-white/[0.12]"
                                        )}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <s.icon className="h-4 w-4 text-white/70" />
                                            {s.label}
                                        </span>
                                        <ArrowUpRight className="h-4 w-4 text-white/50 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </motion.section>
                )}

                {/* About */}
                {cv.summary && (
                    <motion.section
                        {...fadeUp(0.1)}
                        className={cn(card, "p-6 sm:p-7", stack.length > 0 ? "lg:col-span-5" : "md:col-span-2 lg:col-span-12")}
                    >
                        <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-brand-50 text-brand">
                            <User className="h-[18px] w-[18px]" />
                        </span>
                        <h2 className="mt-5 text-base font-semibold leading-[22px] text-ink">About</h2>
                        <p className="mt-2 text-[15px] leading-6 text-ink-2">{cv.summary}</p>
                    </motion.section>
                )}

                {/* Tech stack (or skills when no jobs list a stack yet) */}
                {stack.length > 0 && (
                    <motion.section
                        {...fadeUp(0.15)}
                        className={cn(card, "p-6 sm:p-7", cv.summary ? "lg:col-span-7" : "md:col-span-2 lg:col-span-12")}
                    >
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="text-base font-semibold leading-[22px] text-ink">{usesTechStack ? "Tech stack" : "Skills"}</h2>
                            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-soft text-ink-3">
                                <Cpu className="h-[18px] w-[18px]" />
                            </span>
                        </div>
                        <ul className="mt-5 flex flex-wrap gap-2">
                            {stack.map((tech, i) => (
                                <li
                                    key={i}
                                    className={cn(
                                        "inline-flex h-9 items-center rounded-full border px-3.5 text-[13px] font-medium",
                                        usesTechStack && i < 3
                                            ? "border-brand-200 bg-brand-50 text-brand-deep"
                                            : "border-line bg-white text-ink-2"
                                    )}
                                >
                                    {tech}
                                </li>
                            ))}
                        </ul>
                    </motion.section>
                )}

                {/* Experience */}
                {cv.work_experience.length > 0 && (
                    <motion.section {...fadeUp(0.2)} className={cn(card, "p-6 sm:p-8 md:col-span-2 lg:col-span-12")}>
                        <div className="flex items-center gap-4">
                            <h2 className="text-xl font-medium leading-[26px] tracking-[-0.015em] text-ink">Experience</h2>
                            <span aria-hidden className="h-px flex-1 bg-line" />
                        </div>
                        <ul className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                            {cv.work_experience.map((job, i) => {
                                const { title, company } = jobLines(job);
                                return (
                                    <li key={i} className="flex flex-col rounded-xl bg-soft p-4">
                                        <div className="flex items-center gap-3">
                                            <CompanyMark name={company || title} size={38} />
                                            <div className="min-w-0">
                                                <h3 className="line-clamp-2 text-[15px] font-semibold leading-5 text-ink">{title}</h3>
                                                {company && <p className="truncate text-[13px] leading-[18px] text-ink-3">{company}</p>}
                                            </div>
                                        </div>
                                        {job.description && (
                                            <p className="mt-3 line-clamp-3 text-[13px] leading-5 text-ink-3">{job.description}</p>
                                        )}
                                        {job.duration && (
                                            <span className="mt-auto pt-4 font-mono text-xs leading-4 text-ink-4">{job.duration}</span>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </motion.section>
                )}

                <PoweredBy className="py-8 md:col-span-2 lg:col-span-12" />
            </div>
        </div>
    );
};

export default function PublicProfilePage() {
    const params = useParams();
    const username = params.username as string;
    const [profile, setProfile] = useState<PublicProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        const url = apiAbsoluteUrl(`/api/u/${encodeURIComponent(username)}`);

        fetch(url, { credentials: "omit" })
            .then((res) => {
                if (!res.ok) throw new Error("not found");
                return res.json();
            })
            .then((data) => {
                if (!data?.user) throw new Error("not found");
                setProfile(data);
            })
            .catch(() => setNotFound(true))
            .finally(() => setLoading(false));
    }, [username]);

    if (loading) {
        return (
            <div role="status" aria-label="Loading profile" className="flex min-h-screen items-center justify-center bg-canvas">
                <Loader2 className="h-6 w-6 animate-spin text-ink-4" />
            </div>
        );
    }

    if (notFound || !profile) {
        return (
            <div className="flex min-h-screen flex-col bg-canvas">
                <div className="px-6 pt-6">
                    <Logo href="/" className={cn("w-fit rounded-lg", focusRing)} />
                </div>
                <main className="flex flex-1 flex-col items-center justify-center px-4 pb-20 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-white text-ink-3">
                        <Globe className="h-5 w-5" />
                    </span>
                    <h1 className="mt-5 text-2xl font-medium leading-[30px] tracking-[-0.025em] text-ink">Profile not found</h1>
                    <p className="mt-2 max-w-sm text-sm leading-5 text-ink-3">This profile doesn’t exist or has been set to private.</p>
                    <Button variant="primary" href="/" className="mt-6">
                        Go to Offerra
                    </Button>
                </main>
            </div>
        );
    }

    const theme = profile.user.profile_theme || 'modern';

    if (theme === 'minimalist') {
        return <MinimalistLayout profile={profile} />;
    }

    if (theme === 'bento') {
        return <BentoLayout profile={profile} />;
    }

    return <ModernLayout profile={profile} />;
}
