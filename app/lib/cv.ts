/* A CV, a tailoring, and the sums behind the match score.
   The scoring repeats app/Services/Cv/JobMatcher.php in the backend, so keep the two in step. */

export type CvLink = { label: string; value: string };
export type CvRole = { title: string; company: string; duration: string; location: string; bullets: string[] };
export type CvProject = { name: string; description: string; url: string };
export type CvSchool = { degree: string; institution: string; year: string; gpa: string };
export type CvSection = { title: string; content: string };

export type CvDocument = {
    full_name: string;
    email: string;
    phone: string;
    location: string;
    current_title: string;
    summary: string;
    links: CvLink[];
    skills: string[];
    work_experience: CvRole[];
    projects: CvProject[];
    education: CvSchool[];
    certifications: string[];
    languages: string[];
    custom_sections: CvSection[];
};

export type CvRecord = {
    id: string;
    filename: string | null;
    profile_name: string | null;
    document: CvDocument;
    parsed_data: Record<string, unknown> | null;
    is_active: boolean;
    is_tailored: boolean;
    source_profile_id: string | null;
    job: { id: string; title: string; company: string } | null;
    parsed_at: string | null;
    created_at: string;
    updated_at: string;
};

export type RequirementStatus = "stated" | "listed" | "implied" | "missing";

export type Requirement = {
    id: string;
    label: string;
    type: "skill" | "experience";
    importance: "must" | "nice";
    terms: string[];
    evidence: string | null;
    status: RequirementStatus;
};

export type CvEdit = {
    id: string;
    target: string;
    section: "summary" | "experience" | "project";
    label: string;
    before: string;
    after: string;
    reason: string;
    requirement_ids: string[];
    question: string | null;
    check: string | null;
};

export type Decisions = { edits: Record<string, { on: boolean; text: string }>; skills: string[] };

export type Tailoring = {
    id: string;
    job_application_id: string | null;
    user_profile_id: string | null;
    saved_profile_id: string | null;
    job_title: string | null;
    company: string | null;
    job_description: string;
    result: {
        source: CvDocument;
        requirements: Requirement[];
        edits: CvEdit[];
        skills_to_add: string[];
        gaps: { requirement: string; importance: "must" | "nice"; advice: string }[];
        score: { before: number; after: number };
    };
    decisions: Decisions;
    score_before: number;
    score_after: number;
    created_at: string;
    updated_at: string;
};

export type TailoringSummary = Pick<
    Tailoring,
    "id" | "job_application_id" | "saved_profile_id" | "job_title" | "company" | "score_before" | "score_after" | "created_at" | "updated_at"
>;

export const EMPTY_CV: CvDocument = {
    full_name: "",
    email: "",
    phone: "",
    location: "",
    current_title: "",
    summary: "",
    links: [],
    skills: [],
    work_experience: [],
    projects: [],
    education: [],
    certifications: [],
    languages: [],
    custom_sections: [],
};

export function cvName(cv?: Pick<CvRecord, "profile_name" | "filename"> | null) {
    return cv?.profile_name || cv?.filename || "Untitled CV";
}

export function jobLabel(job?: { job_title?: string | null; title?: string | null; company?: string | null } | null) {
    return [job?.job_title ?? job?.title, job?.company].filter(Boolean).join(" at ");
}

/** The CV with the accepted edits and skills in place. */
export function applyDecisions(source: CvDocument, edits: CvEdit[], decisions: Decisions): CvDocument {
    const cv: CvDocument = structuredClone(source);
    for (const edit of edits) {
        const decision = decisions.edits[edit.id];
        if (!decision?.on) continue;
        const bullet = /^e(\d+)b(\d+)$/.exec(edit.target);
        const project = /^p(\d+)$/.exec(edit.target);
        if (edit.target === "summary") cv.summary = decision.text;
        else if (bullet && cv.work_experience[+bullet[1]]?.bullets[+bullet[2]] !== undefined) cv.work_experience[+bullet[1]].bullets[+bullet[2]] = decision.text;
        else if (project && cv.projects[+project[1]]) cv.projects[+project[1]].description = decision.text;
    }
    const have = new Set(cv.skills.map((s) => s.toLowerCase()));
    cv.skills = [...cv.skills, ...decisions.skills.filter((s) => !have.has(s.toLowerCase()))];
    return cv;
}

const POINTS: Record<RequirementStatus, number> = { stated: 1, listed: 0.7, implied: 0.4, missing: 0 };

export function scoreCv(requirements: Requirement[], cv: CvDocument) {
    let total = 0;
    let earned = 0;
    for (const r of requirements) {
        const weight = r.importance === "nice" ? 1 : 3;
        total += weight;
        earned += weight * POINTS[requirementStatus(r, cv)];
    }
    return total ? Math.round((earned / total) * 100) : 0;
}

export function requirementStatus(requirement: Requirement, cv: CvDocument): RequirementStatus {
    const body = [
        cv.summary,
        ...cv.work_experience.flatMap((r) => [r.title, ...r.bullets]),
        ...cv.projects.map((p) => `${p.name} ${p.description}`),
    ].join("\n");
    if (mentions(body, requirement.terms)) return "stated";
    if (mentions(plainText(cv), requirement.terms)) return "listed";
    if (requirement.evidence?.trim()) return requirement.type === "experience" ? "stated" : "implied";
    return "missing";
}

export function plainText(cv: CvDocument) {
    return [
        cv.current_title,
        cv.summary,
        cv.skills.join(", "),
        ...cv.work_experience.flatMap((r) => [`${r.title} ${r.company} ${r.duration}`, ...r.bullets]),
        ...cv.projects.map((p) => `${p.name} ${p.description} ${p.url}`),
        ...cv.education.map((e) => `${e.degree} ${e.institution} ${e.year} ${e.gpa}`),
        cv.certifications.join(", "),
        cv.languages.join(", "),
        ...cv.custom_sections.map((s) => `${s.title} ${s.content}`),
    ]
        .filter(Boolean)
        .join("\n");
}

export function mentions(text: string, terms: string[]) {
    return terms.some((term) => pattern(term)?.test(text));
}

/** Whole words only; "Node.js", "NodeJS" and "node js" are the same tool, and "Go" must be written with a capital. */
function pattern(raw: string): RegExp | null {
    const term = raw.trim();
    const pieces = term.split(/[\s.\-/]+/).filter(Boolean);
    if (!pieces.length) return null;
    let body = pieces.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s.\\-/]*");
    if (term.startsWith(".")) body = `\\.${body}`;
    if (term.length >= 4 && /[a-z]$/i.test(term)) body += "s?";
    return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}+#])`, term.length <= 2 ? "u" : "iu");
}

/** Numbers in a line that the CV itself doesn't contain. */
export function newNumbers(line: string, source: CvDocument) {
    const numbers = (text: string) => new Set((text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, "")));
    const known = numbers(plainText(source));
    return [...numbers(line)].filter((n) => !known.has(n));
}
