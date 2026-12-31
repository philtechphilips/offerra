"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/app/lib/utils";

/** A name in handwriting that writes itself, left to right. Change `play` to write it again. */
export function Signature({ name, delay = 0, duration = 1.6, play = true, className }: { name: string; delay?: number; duration?: number; play?: boolean; className?: string }) {
    const reduced = useReducedMotion();
    return (
        <motion.span
            className={cn("inline-block whitespace-nowrap px-1 pt-3 font-signature leading-[1.15]", className)}
            initial={reduced ? false : { clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: play || reduced ? "inset(0 -6% 0 0)" : "inset(0 100% 0 0)" }}
            transition={{ duration: play ? duration : 0, delay: play ? delay : 0, ease: [0.45, 0.05, 0.35, 1] }}
        >
            {name}
        </motion.span>
    );
}
