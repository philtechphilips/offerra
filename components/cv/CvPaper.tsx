"use client";

import type { ReactNode } from "react";
import type { CvDocument } from "@/app/lib/cv";
import { CV_INK, CV_SOFT, PAGE, TEMPLATES, type TemplateId } from "@/app/lib/cvTemplates";
import { contactLine, sectionLines } from "@/app/lib/cvExport";
import { cn } from "@/app/lib/utils";

type Props = {
    cv: CvDocument;
    template?: TemplateId;
    /** Lets a page mark up single lines, e.g. to show an edit. `target` is "summary", "e0b2" or "p1". */
    line?: (target: string, text: string) => ReactNode;
    skill?: (name: string) => ReactNode;
    /** "reading" keeps the text a comfortable size instead of shrinking the page to fit. */
    size?: "page" | "reading";
    className?: string;
};

/**
 * A CV as an A4 page. One em is one point on the page, and the page scales to its container, so the
 * sizes here are the same ones the PDF uses.
 */
export function CvPaper({ cv, template = "modern", line = (_, text) => text, skill, size = "page", className }: Props) {
    const t = TEMPLATES[template];
    const em = (pt: number) => `${pt}em`;
    // Children of an element with its own font size need their spacing divided by that size.
    const text = (size: number, leading: number) => ({ fontSize: em(size), lineHeight: leading / size });

    // Plain functions rather than components, so a re-render keeps the lines (and keyboard focus) in place.
    const heading = (children: ReactNode) => (
        <h3 style={{ ...text(t.heading, t.heading * 1.3), color: t.accent, marginTop: em(t.sectionGap / t.heading), paddingBottom: em(4 / t.heading), marginBottom: em(7 / t.heading), borderBottom: "1px solid #C9D2E6", fontWeight: 600 }}>
            {children}
        </h3>
    );
    const titled = ({ left, right, sub, first }: { left: string; right?: string; sub?: string; first: boolean }) => (
        <div style={{ marginTop: first ? 0 : em(t.itemGap), marginBottom: em(2) }}>
            <div className="flex items-baseline justify-between gap-3">
                <span style={{ ...text(t.base + 0.6, t.leading), fontWeight: 600 }}>{left}</span>
                {right && <span className="shrink-0" style={{ ...text(t.base, t.leading), color: CV_SOFT }}>{right}</span>}
            </div>
            {sub && <div style={{ ...text(t.base, t.leading), color: CV_SOFT }}>{sub}</div>}
        </div>
    );
    const bullets = (items: { key: string; node: ReactNode }[]) => (
        <ul style={text(t.base, t.leading)}>
            {items.map((item) => (
                <li key={item.key} className="flex" style={{ marginBottom: em(1.5 / t.base) }}>
                    <span aria-hidden className="shrink-0" style={{ width: em(13 / t.base), paddingLeft: em(2 / t.base) }}>
                        •
                    </span>
                    <span className="min-w-0 flex-1">{item.node}</span>
                </li>
            ))}
        </ul>
    );

    return (
        <div className={cn("w-full [container-type:inline-size]", className)}>
            <article
                className="overflow-hidden rounded-[14px] border border-line-strong bg-white"
                style={{
                    // Smaller layouts still read at the same size on screen.
                    fontSize: size === "reading" ? `${15 / t.base}px` : `calc(100cqw / ${PAGE.width})`,
                    minHeight: size === "reading" ? undefined : em(PAGE.height),
                    padding: size === "reading" ? "clamp(20px, 6.5cqw, 48px)" : em(t.margin),
                    color: CV_INK,
                    fontFamily: t.font === "serif" ? "var(--font-cv-serif)" : "var(--font-cv-sans)",
                    overflowWrap: "anywhere",
                }}
            >
                <header className={cn(t.centered && "text-center")}>
                    <h2 style={{ ...text(t.name_size, t.name_size * 1.25), fontWeight: 600 }}>{cv.full_name || "Your name"}</h2>
                    {cv.current_title && <p style={{ ...text(t.base + 1.5, t.leading + 2), color: t.accent }}>{cv.current_title}</p>}
                    <p className={cn("flex flex-wrap", t.centered && "justify-center")} style={{ ...text(t.base, t.leading), color: CV_SOFT, columnGap: em(12 / t.base) }}>
                        {contactLine(cv).map((c) => (
                            <span key={c}>{c}</span>
                        ))}
                    </p>
                    {cv.links.length > 0 && (
                        <p className={cn("flex flex-wrap", t.centered && "justify-center")} style={{ ...text(t.base, t.leading), color: CV_SOFT, columnGap: em(14 / t.base) }}>
                            {cv.links.map((l) => (
                                <span key={l.value}>{l.value}</span>
                            ))}
                        </p>
                    )}
                </header>

                {cv.summary && (
                    <section>
                        {heading("Summary")}
                        <p style={text(t.base, t.leading)}>{line("summary", cv.summary)}</p>
                    </section>
                )}
                {cv.work_experience.length > 0 && (
                    <section>
                        {heading("Experience")}
                        {cv.work_experience.map((r, i) => (
                            <div key={i}>
                                {titled({ first: i === 0, left: r.title || r.company, right: r.duration, sub: r.title ? [r.company, r.location].filter(Boolean).join(", ") : r.location })}
                                {bullets(r.bullets.map((b, j) => ({ key: `${i}-${j}`, node: line(`e${i}b${j}`, b) })))}
                            </div>
                        ))}
                    </section>
                )}
                {cv.projects.length > 0 && (
                    <section>
                        {heading("Projects")}
                        {cv.projects.map((p, i) => (
                            <div key={i}>
                                {titled({ first: i === 0, left: p.name, right: p.url })}
                                {p.description && <p style={text(t.base, t.leading)}>{line(`p${i}`, p.description)}</p>}
                            </div>
                        ))}
                    </section>
                )}
                {cv.skills.length > 0 && (
                    <section>
                        {heading("Skills")}
                        <p style={text(t.base, t.leading)}>
                            {cv.skills.map((s, i) => (
                                <span key={s}>
                                    {skill ? skill(s) : s}
                                    {i < cv.skills.length - 1 && ", "}
                                </span>
                            ))}
                        </p>
                    </section>
                )}
                {cv.education.length > 0 && (
                    <section>
                        {heading("Education")}
                        {cv.education.map((e, i) => (
                            <div key={i}>{titled({ first: i === 0, left: e.degree || e.institution, right: e.year, sub: [e.degree ? e.institution : "", e.gpa ? `Grade: ${e.gpa}` : ""].filter(Boolean).join(", ") })}</div>
                        ))}
                    </section>
                )}
                {cv.certifications.length > 0 && (
                    <section>
                        {heading("Certifications")}
                        {bullets(cv.certifications.map((c) => ({ key: c, node: c })))}
                    </section>
                )}
                {cv.languages.length > 0 && (
                    <section>
                        {heading("Languages")}
                        <p style={text(t.base, t.leading)}>{cv.languages.join(", ")}</p>
                    </section>
                )}
                {cv.custom_sections
                    .filter((s) => s.content.trim())
                    .map((s, i) => (
                        <section key={i}>
                            {heading(s.title || "More")}
                            {sectionLines(s.content).map((l, j) =>
                                l.bullet ? <div key={j}>{bullets([{ key: String(j), node: l.text }])}</div> : <p key={j} style={text(t.base, t.leading)}>{l.text}</p>
                            )}
                        </section>
                    ))}
            </article>
        </div>
    );
}
