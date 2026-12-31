import type { ComponentType } from "react";
import { Bell, CalendarDays, Clock, PenLine, Sparkles, MessageCircleQuestion } from "lucide-react";
import type { JobApplication } from "@/app/store/jobStore";

/** Parse a Y-m-d (local day) or full timestamp; null when missing or invalid. */
export function parseDay(value?: string | null) {
    if (!value) return null;
    const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    return isNaN(d.getTime()) ? null : d;
}

/** Days from today to `date` (0 = today, negative = past). */
export function daysFromToday(date: Date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return Math.round((d.getTime() - today.getTime()) / 86400000);
}

/** "Today", "1d", "5d", "2w", "3mo" since a timestamp. */
export function shortAgo(value?: string | null) {
    const d = parseDay(value);
    if (!d) return "";
    const days = -daysFromToday(d);
    if (days <= 0) return "Today";
    if (days < 7) return `${days}d`;
    if (days < 30) return `${Math.floor(days / 7)}w`;
    return `${Math.floor(days / 30)}mo`;
}

export type NextStep = {
    label: string;
    icon: ComponentType<{ className?: string }>;
    tone: "default" | "due" | "overdue";
};

/** What to do next for a job, from its follow-up or its stage. */
export function nextStep(job: JobApplication): NextStep {
    const follow = parseDay(job.follow_up_date);
    if (follow) {
        const diff = daysFromToday(follow);
        const when =
            diff === 0
                ? "today"
                : diff === 1
                  ? "tomorrow"
                  : diff < 0
                    ? `${Math.abs(diff)} ${Math.abs(diff) === 1 ? "day" : "days"} late`
                    : diff < 7
                      ? follow.toLocaleDateString(undefined, { weekday: "long" })
                      : follow.toLocaleDateString(undefined, { day: "numeric", month: "short" });
        const label = job.follow_up_note ? `${job.follow_up_note}, ${when}` : `Follow up ${when}`;
        return { label, icon: job.status === "interview" ? CalendarDays : Bell, tone: diff < 0 ? "overdue" : diff <= 2 ? "due" : "default" };
    }
    switch (job.status) {
        case "tracking":
            return { label: "Tailor your CV", icon: Sparkles, tone: "default" };
        case "applied":
            return { label: "Waiting to hear back", icon: Clock, tone: "default" };
        case "interview":
            return { label: "Practise for it", icon: CalendarDays, tone: "default" };
        case "offer":
            return { label: "Read it and sign", icon: PenLine, tone: "default" };
        default:
            return { label: "Ask for feedback", icon: MessageCircleQuestion, tone: "default" };
    }
}

/** Where the job is, in a few words. */
export function jobPlace(job: Pick<JobApplication, "is_remote" | "location">) {
    const place = job.location && !["Not specified", "Unknown"].includes(job.location) ? job.location : "";
    if (!job.is_remote) return place;
    return place && !/remote/i.test(place) ? `Remote, ${place}` : "Remote";
}
