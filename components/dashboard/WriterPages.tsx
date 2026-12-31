"use client";

import { COVER_LETTER, DraftEditor, PROPOSAL, WriterStart } from "@/components/dashboard/Writer";

const KINDS = { COVER_LETTER, PROPOSAL };

export function WriterPage({ kind }: { kind: keyof typeof KINDS }) {
    return <WriterStart writer={KINDS[kind]} />;
}

export function DraftPage({ kind, id }: { kind: keyof typeof KINDS; id: string }) {
    return <DraftEditor key={id} writer={KINDS[kind]} id={id} />;
}
