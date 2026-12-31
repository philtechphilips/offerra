import { cn } from "@/app/lib/utils";

/** A day on a small calendar tile. */
export function DateTile({ date, tone = "soft", className }: { date: Date; tone?: "soft" | "brand" | "night"; className?: string }) {
    return (
        <span className={cn("flex h-[54px] w-[54px] shrink-0 flex-col items-center justify-center rounded-[14px]", tone === "brand" ? "bg-brand text-white" : tone === "night" ? "bg-white/12 text-white" : "bg-soft text-ink", className)}>
            <span className={cn("text-[13px] font-medium leading-4", tone === "soft" ? "text-ink-3" : "text-white/80")}>{date.toLocaleDateString(undefined, { month: "short" })}</span>
            <span className="font-display text-[21px] font-medium leading-6">{date.getDate()}</span>
        </span>
    );
}
