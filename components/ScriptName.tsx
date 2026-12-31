import { scriptLetters } from "@/app/lib/script";

/** A name in the handwriting font, with the dots under ṣ, ẹ and ọ drawn on. */
export function ScriptName({ children: name }: { children: string }) {
    const letters = scriptLetters(name);
    if (!letters.some((l) => l.dot)) return <>{letters.map((l) => l.char).join("")}</>;
    return (
        <span role="text" aria-label={name}>
            {letters.map((l, i) =>
                l.dot ? (
                    <span key={i} className="relative">
                        {l.char}
                        <span aria-hidden className="absolute bottom-[0.33em] left-[34%] h-[0.05em] w-[0.055em] rounded-full bg-current" />
                    </span>
                ) : (
                    l.char
                )
            )}
        </span>
    );
}
