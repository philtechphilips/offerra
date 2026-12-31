"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { errorCode, errorMessage } from "@/app/lib/errors";
import { Button, PageHead } from "@/components/dashboard/ui";
import { DraftList, SetupFields, useDrafts, useWriterSetup } from "@/components/dashboard/Writer";
import { Working } from "@/components/dashboard/pickers";
import { readiness, type Question } from "@/app/lib/practice";

export default function PracticePage() {
    const router = useRouter();
    const setup = useWriterSetup();
    const { drafts, remove } = useDrafts("interview_prep");
    const [busy, setBusy] = useState(false);

    const run = async () => {
        setBusy(true);
        try {
            const res = await api.post("/cv/interview-prep", setup.payload);
            router.push(`/dashboard/prep/${res.data.draft_id}`);
        } catch (err) {
            setBusy(false);
            toast.error(errorMessage(err));
            if (errorCode(err) === "NOT_ENOUGH_CREDITS") router.push("/dashboard/billing");
        }
    };

    if (busy) {
        return (
            <div className="mx-auto max-w-[720px] pt-6">
                <Working title={setup.job && setup.mode === "saved" ? `Getting ${setup.job.company}’s questions ready` : "Getting your questions ready"} steps={["Reading the post like a hiring manager", "Finding what they’ll press you on", "Writing 14 to 18 questions", "Drafting answers from your CV"]} seconds={45} />
            </div>
        );
    }

    return (
        <div className="space-y-12">
            <PageHead title="Practice" subtitle="The questions this team is likely to ask you, with answers drafted from your own CV. Say them out loud before the day." />
            <div className="max-w-[760px] space-y-9">
                <SetupFields setup={setup} />
                <Button variant="primary" size="lg" disabled={!setup.ready} onClick={run} iconRight={ArrowRight} className="w-full sm:w-auto sm:min-w-[240px]">
                    Get my questions
                </Button>
            </div>
            <DraftList
                title="Pick up where you left off"
                base="/dashboard/prep"
                drafts={drafts}
                onRemove={remove}
                note={(d) => {
                    const guide = (d.content.prep_guide as Question[]) ?? [];
                    const { ready } = readiness(guide, d.content.progress);
                    return ready ? `${ready} of ${guide.length} ready` : `${guide.length} questions`;
                }}
            />
        </div>
    );
}
