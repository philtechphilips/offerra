"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Pause, Play, RotateCcw, Square } from "lucide-react";
import { clock } from "@/app/lib/practice";
import { cn } from "@/app/lib/utils";

const BARS = 56;

/**
 * Records an answer so you can hear yourself back. The recording stays in this tab: it is never
 * uploaded, and it is gone when you move on.
 */
export function Recorder() {
    const [state, setState] = useState<"idle" | "recording" | "done" | "blocked">("idle");
    const [seconds, setSeconds] = useState(0);
    const [levels, setLevels] = useState<number[]>([]);
    const [playing, setPlaying] = useState(false);
    const [played, setPlayed] = useState(0);
    const recorder = useRef<MediaRecorder | null>(null);
    const audio = useRef<HTMLAudioElement | null>(null);
    const url = useRef<string | null>(null);
    const stopMeter = useRef<() => void>(() => {});

    const reset = useCallback(() => {
        stopMeter.current();
        if (recorder.current?.state === "recording") recorder.current.stop();
        recorder.current?.stream.getTracks().forEach((t) => t.stop());
        recorder.current = null;
        audio.current?.pause();
        audio.current = null;
        if (url.current) URL.revokeObjectURL(url.current);
        url.current = null;
        setState("idle");
        setSeconds(0);
        setLevels([]);
        setPlaying(false);
        setPlayed(0);
    }, []);

    useEffect(() => reset, [reset]);

    const start = async () => {
        reset();
        let stream: MediaStream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch {
            setState("blocked");
            return;
        }
        const chunks: Blob[] = [];
        const rec = new MediaRecorder(stream);
        recorder.current = rec;
        rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        rec.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
            if (recorder.current !== rec) return; // started again or moved on
            url.current = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
            const el = new Audio(url.current);
            el.onended = () => {
                setPlaying(false);
                setPlayed(0);
            };
            el.ontimeupdate = () => setPlayed(el.currentTime);
            audio.current = el;
            setState("done");
        };

        const context = new AudioContext();
        const analyser = context.createAnalyser();
        analyser.fftSize = 512;
        context.createMediaStreamSource(stream).connect(analyser);
        const buffer = new Uint8Array(analyser.fftSize);
        const started = performance.now();
        const timer = setInterval(() => {
            analyser.getByteTimeDomainData(buffer);
            const loudness = Math.sqrt(buffer.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / buffer.length);
            setLevels((l) => [...l, Math.min(1, loudness * 5)]);
            setSeconds((performance.now() - started) / 1000);
        }, 120);
        stopMeter.current = () => {
            clearInterval(timer);
            context.close().catch(() => {});
            stopMeter.current = () => {};
        };
        rec.start();
        setState("recording");
    };

    const stop = () => {
        stopMeter.current();
        recorder.current?.stop();
    };

    const toggle = () => {
        const el = audio.current;
        if (!el) return;
        if (playing) el.pause();
        else el.play();
        setPlaying(!playing);
    };

    // While recording: the last few seconds. Afterwards: the whole answer, squeezed to fit.
    const bars =
        state === "done"
            ? Array.from({ length: BARS }, (_, i) => {
                  const from = Math.floor((i / BARS) * levels.length);
                  const to = Math.max(from + 1, Math.floor(((i + 1) / BARS) * levels.length));
                  return Math.max(0.05, ...levels.slice(from, to));
              })
            : Array.from({ length: BARS }, (_, i) => levels[levels.length - BARS + i] ?? 0.05);

    const big = "flex h-16 w-16 shrink-0 items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-4 focus-visible:ring-white/40";
    return (
        <div>
            <div className="flex items-center gap-5">
                {state === "recording" ? (
                    <button onClick={stop} aria-label="Stop recording" className={cn(big, "bg-white text-ink")}>
                        <Square className="h-5 w-5 fill-current" />
                    </button>
                ) : state === "done" ? (
                    <button onClick={toggle} aria-label={playing ? "Pause" : "Play your answer"} className={cn(big, "bg-white text-ink")}>
                        {playing ? <Pause className="h-6 w-6 fill-current" /> : <Play className="ml-0.5 h-6 w-6 fill-current" />}
                    </button>
                ) : (
                    <button onClick={start} aria-label="Record your answer" className={cn(big, "bg-brand text-white hover:bg-[#3A64F5]")}>
                        <Mic className="h-6 w-6" />
                    </button>
                )}
                <div aria-hidden className="flex h-14 min-w-0 flex-1 items-center gap-[3px] overflow-hidden">
                    {bars.map((level, i) => (
                        <span
                            key={i}
                            style={{ height: `${8 + level * 92}%` }}
                            className={cn("min-w-0 flex-1 rounded-full transition-[height] duration-100", state === "done" && seconds && i / BARS <= played / seconds && played > 0 ? "bg-white" : state === "idle" || state === "blocked" ? "bg-white/20" : "bg-brand-300")}
                        />
                    ))}
                </div>
                <span className="w-14 shrink-0 text-right text-[19px] font-medium tabular-nums text-white">{clock(playing ? played : seconds)}</span>
            </div>
            <div className="mt-4 flex min-h-6 items-center justify-between gap-4 text-[15px] text-white/75">
                <p role="status">
                    {state === "blocked"
                        ? "Your browser didn’t let Offerra use the microphone. Allow it in the address bar, or just answer out loud."
                        : state === "recording"
                          ? "Recording. Aim for about two minutes."
                          : state === "done"
                            ? "Listen back. Only you can hear this; it isn’t uploaded."
                            : "Say your answer out loud, then listen back."}
                </p>
                {state === "done" && (
                    <button onClick={start} className="inline-flex shrink-0 items-center gap-1.5 font-medium text-white hover:underline">
                        <RotateCcw className="h-4 w-4" />
                        Try again
                    </button>
                )}
            </div>
        </div>
    );
}
