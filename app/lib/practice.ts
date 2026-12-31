export type Question = { category: string; question: string; suggested_answer: string; why_this_works: string };
export type Mark = "ready" | "again";
export type Progress = Record<string, Mark>;

export function toProgress(value: unknown): Progress {
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Progress) : {};
}

export function readiness(guide: Question[], progress: unknown) {
    const marks = toProgress(progress);
    const ready = guide.filter((_, i) => marks[i] === "ready").length;
    return { ready, percent: guide.length ? Math.round((ready / guide.length) * 100) : 0 };
}

/** Splits a labelled STAR answer into its parts; null when the answer isn't one. */
export function starParts(answer: string): { label: string; text: string }[] | null {
    const re = /(?:^|\n|\s)\**\s*(Situation|Task|Action|Result)s?\s*\**\s*[:\u2014\u2013-]\s*\**/gi;
    const marks = [...answer.matchAll(re)].map((m) => ({ label: m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(), start: m.index, end: m.index + m[0].length }));
    if (marks.length < 2) return null;
    const parts = marks.map((mark, i) => ({ label: mark.label, text: answer.slice(mark.end, marks[i + 1]?.start).trim().replace(/\*\*/g, "") }));
    const lead = answer.slice(0, marks[0].start).trim();
    if (lead) parts.unshift({ label: "", text: lead.replace(/\*\*/g, "") });
    return parts.filter((p) => p.text);
}

export function clock(seconds: number) {
    const s = Math.max(0, Math.floor(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
