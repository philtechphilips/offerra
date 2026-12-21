"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";

const TARGETS = "[data-reveal]:not([data-revealed]), [data-reveal-group] > :not([data-revealed])";
const STAGGER_MS = 90;
const DURATION_MS = 900;
/** How long something may sit at the very bottom edge before it comes in anyway. */
const EDGE_WAIT_MS = 500;

/**
 * Brings content in as it scrolls into view, once. Mark an element with `data-reveal` (or
 * `data-reveal="fade"` / `"scale"`), or a container with `data-reveal-group` so its children follow
 * one another. Anything that arrives later (client navigation, loaded data) is picked up as well.
 * The look lives in app/motion.css; with reduced motion everything is simply shown.
 */
export function ScrollReveal() {
    useEffect(() => {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const watched = new WeakSet<Element>();
        const doneTimers = new Set<number>();
        const edgeTimers = new Map<Element, number>();

        // Once the transition is over, drop the reveal styles so the element's own transitions apply again.
        const show = (el: HTMLElement, delay: number) => {
            if (!el.style.getPropertyValue("--reveal-delay")) el.style.setProperty("--reveal-delay", `${delay}ms`);
            el.setAttribute("data-revealed", "");
            const wait = (parseFloat(el.style.getPropertyValue("--reveal-delay")) || 0) + DURATION_MS;
            const t = window.setTimeout(() => {
                doneTimers.delete(t);
                el.setAttribute("data-reveal-done", "");
            }, wait);
            doneTimers.add(t);
        };

        const reveal = (entries: IntersectionObserverEntry[]) => {
            // Whatever comes into view together goes in reading order, a beat apart.
            entries
                .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
                .forEach((e, i) => {
                    entering.unobserve(e.target);
                    onScreen.unobserve(e.target);
                    clearTimeout(edgeTimers.get(e.target));
                    edgeTimers.delete(e.target);
                    if (!e.target.hasAttribute("data-revealed")) show(e.target as HTMLElement, Math.min(i, 5) * STAGGER_MS);
                });
        };

        // Content comes in once it is a little way up the screen, so the movement is seen.
        const entering = new IntersectionObserver((entries) => reveal(entries.filter((e) => e.isIntersecting)), {
            rootMargin: "0px 0px -8% 0px",
        });
        // Something that stays on screen without getting that far (the end of a page, a short page,
        // a clipped panel) comes in after a moment instead of staying hidden.
        const onScreen = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                clearTimeout(edgeTimers.get(e.target));
                edgeTimers.delete(e.target);
                if (e.isIntersecting) edgeTimers.set(e.target, window.setTimeout(() => reveal([e]), EDGE_WAIT_MS));
            });
        });

        const scan = () => {
            document.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
                if (watched.has(el)) return;
                watched.add(el);
                // Shown as is: inside overlays (modals, drawers keep their own entrance), and a card
                // inside another card, which comes in with its parent.
                const inOverlay = el.closest(".fixed, [role='dialog'], [aria-modal='true']") || getComputedStyle(el).position === "fixed";
                const nested = el.hasAttribute("data-reveal") && el.parentElement?.closest("[data-reveal]");
                if (reduced || inOverlay || nested) {
                    el.setAttribute("data-revealed", "");
                    el.setAttribute("data-reveal-done", "");
                    return;
                }
                entering.observe(el);
                onScreen.observe(el);
            });
        };

        scan();
        let frame = 0;
        const mo = new MutationObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(scan);
        });
        mo.observe(document.body, { childList: true, subtree: true });

        return () => {
            entering.disconnect();
            onScreen.disconnect();
            mo.disconnect();
            cancelAnimationFrame(frame);
            doneTimers.forEach((t) => clearTimeout(t));
            edgeTimers.forEach((t) => clearTimeout(t));
        };
    }, []);

    return null;
}

/** Every framer-motion animation in the app follows the visitor's reduced-motion setting. */
export function MotionPreferences({ children }: { children: ReactNode }) {
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
