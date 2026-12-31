"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { apiAbsoluteUrl } from "@/app/lib/apiOrigin";
import type { CvProject, CvRole, CvSchool } from "@/app/lib/cv";
import { cn } from "@/app/lib/utils";
import { Logo } from "@/components/dashboard/Sidebar";
import { Button, CompanyMark } from "@/components/dashboard/ui";

/* The page people send to recruiters. Three looks, one set of facts: nothing shows that isn't on the
   person's CV or typed into their profile. */

export type PublicProfileData = {
    user: {
        name: string;
        username: string;
        professional_headline: string | null;
        location: string | null;
        linkedin_url: string | null;
        github_url: string | null;
        twitter_url: string | null;
        portfolio_url: string | null;
        profile_theme: "modern" | "minimalist" | "bento" | null;
    };
    cv: {
        summary: string | null;
        skills: string[];
        work_experience: (Partial<CvRole> & { description?: string | null })[];
        education: Partial<CvSchool>[];
        projects: Partial<CvProject>[];
        certifications: string[];
        languages?: string[];
    };
};

type Props = { profile: PublicProfileData };

const href = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);
const ring = "rounded-md outline-none focus-visible:ring-4 focus-visible:ring-brand/20";

function linksOf(user: PublicProfileData["user"]) {
    const all: [string, string | null][] = [
        ["LinkedIn", user.linkedin_url],
        ["GitHub", user.github_url],
        ["X", user.twitter_url],
        ["Portfolio", user.portfolio_url],
    ];
    return all.flatMap(([label, url]) => (url ? [{ label, url: href(url) }] : []));
}

const pointsOf = (role: PublicProfileData["cv"]["work_experience"][number]) => role.bullets ?? (role.description ?? "").split("\n").filter(Boolean);
const schoolLine = (s: Partial<CvSchool>) => [s.degree ? s.institution : null, s.gpa].filter(Boolean).join(", ");

function Out({ url, className, children }: { url: string; className?: string; children: ReactNode }) {
    return (
        <a href={url} target="_blank" rel="noopener noreferrer" className={cn("group inline-flex items-center gap-1 font-medium", ring, className)}>
            {children}
            <ArrowUpRight aria-hidden className="h-[1.1em] w-[1.1em] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
    );
}

function MadeWith({ className }: { className?: string }) {
    return (
        <footer className={cn("flex items-center gap-3 text-[15px] text-ink-3", className)}>
            Made with
            <Logo href="/" className={ring} />
        </footer>
    );
}

/* Modern: a big name, then the CV as wide, quiet rows. */

function Row({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section data-reveal className="grid gap-6 border-t border-line py-12 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12 lg:py-16">
            <h2 className="font-display text-[24px] font-medium leading-[30px] tracking-[-0.025em] text-ink">{title}</h2>
            <div className="min-w-0">{children}</div>
        </section>
    );
}

function Modern({ profile: { user, cv } }: Props) {
    const links = linksOf(user);
    return (
        <div className="min-h-dvh bg-white">
            <header className="bg-soft">
                <div data-rise className="mx-auto max-w-[1120px] px-5 pb-14 pt-20 sm:px-10 sm:pb-20 sm:pt-28">
                    <h1 className="text-balance break-words font-display text-[52px] font-medium leading-[0.98] tracking-[-0.045em] text-ink sm:text-[88px]">{user.name}</h1>
                    <p className="mt-6 text-[20px] leading-[30px] text-ink-3 sm:text-[24px] sm:leading-[34px]">{[user.professional_headline, user.location].filter(Boolean).join(", ")}</p>
                    {links.length > 0 && (
                        <nav aria-label="Links" className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-[17px]">
                            {links.map((l) => (
                                <Out key={l.label} url={l.url} className="text-brand hover:text-brand-deep">
                                    {l.label}
                                </Out>
                            ))}
                        </nav>
                    )}
                </div>
            </header>
            <main className="mx-auto max-w-[1120px] px-5 sm:px-10 [&>section:first-child]:border-t-0">
                {cv.summary && (
                    <Row title="About">
                        <p className="max-w-[720px] text-pretty font-display text-[24px] leading-[35px] tracking-[-0.015em] text-ink">{cv.summary}</p>
                    </Row>
                )}
                {cv.work_experience.length > 0 && (
                    <Row title="Work">
                        <ol className="space-y-12">
                            {cv.work_experience.map((role, i) => (
                                <li key={i} className="flex gap-5">
                                    <CompanyMark name={role.company || role.title} size={46} className="mt-0.5" />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                                            <h3 className="text-[19px] font-medium leading-7 text-ink">{role.title || role.company}</h3>
                                            {role.duration && <p className="text-base text-ink-3">{role.duration}</p>}
                                        </div>
                                        <p className="text-base leading-6 text-ink-3">{[role.title ? role.company : null, role.location].filter(Boolean).join(", ")}</p>
                                        <Points items={pointsOf(role)} className="mt-4" />
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </Row>
                )}
                {cv.projects.length > 0 && (
                    <Row title="Projects">
                        <ul className="grid gap-3 sm:grid-cols-2">
                            {cv.projects.map((p, i) => (
                                <li key={i} className="rounded-[22px] bg-soft p-6">
                                    <ProjectName project={p} className="text-[19px] leading-7" />
                                    {p.description && <p className="mt-2 text-base leading-[25px] text-ink-2">{p.description}</p>}
                                </li>
                            ))}
                        </ul>
                    </Row>
                )}
                {cv.skills.length > 0 && (
                    <Row title="Skills">
                        <p className="max-w-[760px] text-pretty font-display text-[24px] leading-[37px] tracking-[-0.015em] text-ink">{cv.skills.join(", ")}</p>
                    </Row>
                )}
                {cv.education.length > 0 && (
                    <Row title="Education">
                        <Schools items={cv.education} />
                    </Row>
                )}
                {(cv.certifications.length > 0 || (cv.languages?.length ?? 0) > 0) && (
                    <Row title="Also">
                        <Also cv={cv} />
                    </Row>
                )}
            </main>
            <MadeWith className="mx-auto max-w-[1120px] px-5 pb-14 pt-4 sm:px-10" />
        </div>
    );
}

function Points({ items, className }: { items: string[]; className?: string }) {
    if (!items.length) return null;
    return (
        <ul className={cn("max-w-[680px] space-y-2.5 text-base leading-[26px] text-ink-2", className)}>
            {items.map((line, i) => (
                <li key={i} className="relative pl-5">
                    <span aria-hidden className="absolute left-0 top-[11px] h-[5px] w-[5px] rounded-full bg-brand-300" />
                    {line}
                </li>
            ))}
        </ul>
    );
}

function ProjectName({ project, className }: { project: Partial<CvProject>; className?: string }) {
    if (!project.url) return <h3 className={cn("font-medium text-ink", className)}>{project.name || "Project"}</h3>;
    return (
        <h3>
            <Out url={href(project.url)} className={cn("text-ink hover:text-brand", className)}>
                {project.name || "Project"}
            </Out>
        </h3>
    );
}

function Schools({ items }: { items: Partial<CvSchool>[] }) {
    return (
        <ul className="space-y-6">
            {items.map((s, i) => (
                <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-6">
                    <div>
                        <h3 className="text-[19px] font-medium leading-7 text-ink">{s.degree || s.institution}</h3>
                        <p className="text-base leading-6 text-ink-3">{schoolLine(s)}</p>
                    </div>
                    {s.year && <p className="text-base text-ink-3">{s.year}</p>}
                </li>
            ))}
        </ul>
    );
}

function Also({ cv }: { cv: PublicProfileData["cv"] }) {
    return (
        <ul className="space-y-2 text-[17px] leading-[26px] text-ink-2">
            {cv.certifications.map((c) => (
                <li key={c}>{c}</li>
            ))}
            {(cv.languages?.length ?? 0) > 0 && <li>Speaks {cv.languages!.join(", ")}</li>}
        </ul>
    );
}

/* Minimal: one column of text. */

function Part({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="mt-16">
            <h2 className="text-[17px] font-medium leading-7 text-ink">{title}</h2>
            <div className="mt-3">{children}</div>
        </section>
    );
}

function Minimal({ profile: { user, cv } }: Props) {
    const links = linksOf(user);
    return (
        <div className="min-h-dvh bg-white px-6">
            <div data-rise className="mx-auto max-w-[640px] py-20 text-[17px] leading-7 text-ink-2 sm:py-32">
                <h1 className="font-display text-[36px] font-medium leading-[42px] tracking-[-0.035em] text-ink">{user.name}</h1>
                <p className="mt-1 text-ink-3">{[user.professional_headline, user.location].filter(Boolean).join(", ")}</p>
                {cv.summary && <p className="mt-9 text-pretty text-[19px] leading-[31px]">{cv.summary}</p>}
                {links.length > 0 && (
                    <nav aria-label="Links" className="mt-7 flex flex-wrap gap-x-6 gap-y-2">
                        {links.map((l) => (
                            <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer" className={cn("text-ink underline decoration-line-strong underline-offset-[5px] transition-colors hover:decoration-ink", ring)}>
                                {l.label}
                            </a>
                        ))}
                    </nav>
                )}
                {cv.work_experience.length > 0 && (
                    <Part title="Work">
                        <ol className="space-y-9">
                            {cv.work_experience.map((role, i) => (
                                <li key={i}>
                                    <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                                        <h3 className="text-ink">{[role.title, role.company].filter(Boolean).join(", ")}</h3>
                                        {role.duration && <p className="text-base text-ink-3">{role.duration}</p>}
                                    </div>
                                    {pointsOf(role).map((line, j) => (
                                        <p key={j} className="mt-2 text-ink-3">
                                            {line}
                                        </p>
                                    ))}
                                </li>
                            ))}
                        </ol>
                    </Part>
                )}
                {cv.projects.length > 0 && (
                    <Part title="Projects">
                        <ul className="space-y-5">
                            {cv.projects.map((p, i) => (
                                <li key={i}>
                                    <ProjectName project={p} className="font-normal" />
                                    {p.description && <p className="text-ink-3">{p.description}</p>}
                                </li>
                            ))}
                        </ul>
                    </Part>
                )}
                {cv.skills.length > 0 && (
                    <Part title="Skills">
                        <p>{cv.skills.join(", ")}</p>
                    </Part>
                )}
                {cv.education.length > 0 && (
                    <Part title="Education">
                        {cv.education.map((s, i) => (
                            <p key={i}>{[s.degree, s.institution, s.year].filter(Boolean).join(", ")}</p>
                        ))}
                    </Part>
                )}
                {(cv.certifications.length > 0 || (cv.languages?.length ?? 0) > 0) && (
                    <Part title="Also">
                        <Also cv={cv} />
                    </Part>
                )}
                <MadeWith className="mt-20" />
            </div>
        </div>
    );
}

/* Bento: flat blocks of colour, the name biggest. */

function Bento({ profile: { user, cv } }: Props) {
    const links = linksOf(user);
    const tile = "rounded-[28px] p-7 sm:p-9";
    const head = "font-display text-[21px] font-medium leading-7 tracking-[-0.02em]";
    const small = [cv.education.length > 0, cv.certifications.length > 0 || (cv.languages?.length ?? 0) > 0].filter(Boolean).length;
    return (
        <div className="min-h-dvh bg-white p-3 sm:p-4">
            <main data-rise-group className="mx-auto grid max-w-[1320px] gap-3 lg:grid-cols-12">
                <header className={cn(tile, "flex min-h-[340px] flex-col justify-end bg-brand text-white lg:min-h-[420px]", links.length ? "lg:col-span-8" : "lg:col-span-12")}>
                    <h1 className="text-balance break-words font-display text-[48px] font-medium leading-[0.98] tracking-[-0.045em] sm:text-[80px]">{user.name}</h1>
                    <p className="mt-5 text-[19px] leading-7 text-white/90">{[user.professional_headline, user.location].filter(Boolean).join(", ")}</p>
                </header>
                {links.length > 0 && (
                    <nav aria-label="Links" className={cn(tile, "flex flex-col justify-end bg-night text-white lg:col-span-4")}>
                        <ul className="divide-y divide-white/15">
                            {links.map((l) => (
                                <li key={l.label}>
                                    <Out url={l.url} className="w-full justify-between py-4 font-display text-[24px] leading-8 tracking-[-0.02em] hover:text-brand-200">
                                        {l.label}
                                    </Out>
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}
                {cv.summary && (
                    <section className={cn(tile, "bg-brand-100", cv.skills.length ? "lg:col-span-7" : "lg:col-span-12")}>
                        <p className="text-pretty font-display text-[26px] leading-[37px] tracking-[-0.02em] text-ink">{cv.summary}</p>
                    </section>
                )}
                {cv.skills.length > 0 && (
                    <section className={cn(tile, "bg-soft", cv.summary ? "lg:col-span-5" : "lg:col-span-12")}>
                        <h2 className={cn(head, "text-ink")}>Skills</h2>
                        <p className="mt-4 text-[19px] leading-[32px] text-ink-2">{cv.skills.join(", ")}</p>
                    </section>
                )}
                {cv.work_experience.map((role, i) => (
                    <section key={i} className={cn(tile, "bg-soft", cv.work_experience.length === 1 || (i === cv.work_experience.length - 1 && i % 2 === 0) ? "lg:col-span-12" : "lg:col-span-6")}>
                        <CompanyMark name={role.company || role.title} size={46} />
                        <h2 className={cn(head, "mt-6 text-ink")}>{role.title || role.company}</h2>
                        <p className="mt-1 text-base text-ink-3">{[role.title ? role.company : null, role.duration].filter(Boolean).join(", ")}</p>
                        <Points items={pointsOf(role)} className="mt-5" />
                    </section>
                ))}
                {cv.projects.map((p, i) => (
                    <section key={i} className={cn(tile, "bg-brand-50", cv.projects.length === 1 || (i === cv.projects.length - 1 && i % 2 === 0) ? "lg:col-span-12" : "lg:col-span-6")}>
                        <ProjectName project={p} className={head} />
                        {p.description && <p className="mt-3 max-w-[640px] text-[17px] leading-[27px] text-ink-2">{p.description}</p>}
                    </section>
                ))}
                {cv.education.length > 0 && (
                    <section className={cn(tile, "bg-soft", small === 2 ? "lg:col-span-6" : "lg:col-span-12")}>
                        <h2 className={cn(head, "mb-5 text-ink")}>Education</h2>
                        <Schools items={cv.education} />
                    </section>
                )}
                {(cv.certifications.length > 0 || (cv.languages?.length ?? 0) > 0) && (
                    <section className={cn(tile, "bg-soft", small === 2 ? "lg:col-span-6" : "lg:col-span-12")}>
                        <h2 className={cn(head, "mb-5 text-ink")}>Also</h2>
                        <Also cv={cv} />
                    </section>
                )}
            </main>
            <MadeWith className="mx-auto max-w-[1320px] px-3 py-10" />
        </div>
    );
}

export function PublicProfile({ username }: { username: string }) {
    const [profile, setProfile] = useState<PublicProfileData | null>(null);
    const [state, setState] = useState<"loading" | "ready" | "missing" | "failed">("loading");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let current = true;
        fetch(apiAbsoluteUrl(`/api/u/${encodeURIComponent(username)}`), { credentials: "omit", headers: { Accept: "application/json" } })
            .then(async (res) => {
                if (res.status === 404) return "missing" as const;
                if (!res.ok) throw new Error(String(res.status));
                const data = await res.json();
                if (!data?.user) return "missing" as const;
                if (current) setProfile(data);
                return "ready" as const;
            })
            .catch(() => "failed" as const)
            .then((next) => current && setState(next));
        return () => {
            current = false;
        };
    }, [username, attempt]);

    if (state === "loading")
        return (
            <div role="status" aria-label="Loading this page" className="flex min-h-dvh items-center justify-center bg-white">
                <Loader2 className="h-7 w-7 animate-spin text-brand-300" />
            </div>
        );

    if (state !== "ready" || !profile)
        return (
            <div className="flex min-h-dvh flex-col bg-white px-6 py-7 sm:px-12">
                <Logo href="/" />
                <main className="flex flex-1 flex-col justify-center pb-24 sm:items-center sm:text-center">
                    <h1 className="font-display text-[40px] font-medium leading-[46px] tracking-[-0.04em] text-ink">{state === "failed" ? "This page didn’t load" : "There’s no page here"}</h1>
                    <p className="mt-3 max-w-[440px] text-[17px] leading-[27px] text-ink-3">
                        {state === "failed" ? "Check your connection and try again." : "The link may have a typo, or its owner has switched the page off."}
                    </p>
                    <div className="mt-8">
                        {state === "failed" ? (
                            <Button
                                variant="primary"
                                size="lg"
                                onClick={() => {
                                    setState("loading");
                                    setAttempt((n) => n + 1);
                                }}
                            >
                                Try again
                            </Button>
                        ) : (
                            <Button variant="primary" size="lg" href="/">
                                Go to Offerra
                            </Button>
                        )}
                    </div>
                </main>
            </div>
        );

    if (profile.user.profile_theme === "minimalist") return <Minimal profile={profile} />;
    if (profile.user.profile_theme === "bento") return <Bento profile={profile} />;
    return <Modern profile={profile} />;
}
