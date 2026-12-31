"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import api from "@/app/lib/api";
import { errorMessage } from "@/app/lib/errors";
import { cn } from "@/app/lib/utils";
import type { JobApplication } from "@/app/store/jobStore";
import { Button, FormField, inputClass, stageLabel, textareaClass } from "@/components/dashboard/ui";
import { Modal } from "@/components/dashboard/Modal";
import { plainDescription } from "@/components/dashboard/pickers";

export const STAGES: JobApplication["status"][] = ["tracking", "applied", "interview", "offer", "rejected"];

type Form = {
    title: string;
    company: string;
    url: string;
    description: string;
    location: string;
    salary: string;
    type: string;
    is_remote: boolean;
    status: JobApplication["status"];
    follow_up_date: string;
    follow_up_note: string;
};

function fromJob(job: JobApplication | null, status: JobApplication["status"]): Form {
    return {
        title: job?.title ?? "",
        company: job?.company ?? "",
        url: job?.job_url ?? "",
        description: plainDescription(job?.description),
        location: job?.location && !["Not specified", "Unknown"].includes(job.location) ? job.location : "",
        salary: job?.salary ?? "",
        type: job?.type || "Full-time",
        is_remote: Boolean(job?.is_remote),
        status: job?.status ?? status,
        follow_up_date: job?.follow_up_date?.slice(0, 10) ?? "",
        follow_up_note: job?.follow_up_note ?? "",
    };
}

/** Add a job, or edit one. The description is up front because everything else is built from it. */
export function JobForm({ open, job, status = "tracking", onClose, onSaved }: { open: boolean; job: JobApplication | null; status?: JobApplication["status"]; onClose: () => void; onSaved: (job: JobApplication, existing: boolean) => void }) {
    const [form, setForm] = useState<Form>(() => fromJob(job, status));
    const [more, setMore] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        setForm(fromJob(job, status));
        setMore(Boolean(job));
    }, [open, job, status]);

    const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        const url = form.url.trim();
        const originalText = plainDescription(job?.description);
        const payload = {
            title: form.title.trim(),
            company: form.company.trim(),
            url: url ? (/^https?:\/\//i.test(url) ? url : `https://${url}`) : null,
            // Leave a formatted description alone unless its words changed.
            ...(job && form.description === originalText ? {} : { description: form.description.trim() || null }),
            location: form.location.trim() || "Not specified",
            salary: form.salary.trim() || null,
            type: form.type,
            is_remote: form.is_remote,
            status: form.status,
            follow_up_date: form.follow_up_date || null,
            follow_up_note: form.follow_up_note.trim() || null,
        };
        try {
            const res = job ? await api.put(`/jobs/${job.id}`, payload) : await api.post("/jobs", payload);
            onSaved(res.data?.job ?? res.data, Boolean(res.data?.already_saved));
        } catch (err) {
            toast.error(errorMessage(err, "That didn’t save. Try again."));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            width={640}
            title={job ? "Edit this job" : "Add a job"}
            subtitle={job ? undefined : "Found it somewhere the extension doesn’t reach? Add it here."}
            footer={
                <>
                    <Button onClick={onClose}>Cancel</Button>
                    <Button type="submit" form="job-form" variant="primary" loading={busy} disabled={!form.title.trim() || !form.company.trim()}>
                        {job ? "Save changes" : "Add job"}
                    </Button>
                </>
            }
        >
            <form id="job-form" onSubmit={submit} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                    <FormField label="Job title" required>
                        <input required value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Backend Engineer" className={inputClass} />
                    </FormField>
                    <FormField label="Company" required>
                        <input required value={form.company} onChange={(e) => set("company", e.target.value)} placeholder="Paystack" className={inputClass} />
                    </FormField>
                </div>
                <FormField label="Link to the post">
                    <input value={form.url} onChange={(e) => set("url", e.target.value)} placeholder="https://" inputMode="url" className={inputClass} />
                </FormField>
                <FormField label="Job description" hint="Paste the whole post. Your tailored CV, letter and practice questions are built from it.">
                    <textarea rows={7} value={form.description} onChange={(e) => set("description", e.target.value.slice(0, 20000))} className={cn(textareaClass, "resize-y")} />
                </FormField>

                <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className="inline-flex items-center gap-1.5 rounded-lg text-[15px] font-medium text-brand outline-none hover:text-brand-deep focus-visible:ring-4 focus-visible:ring-brand/20">
                    {more ? "Fewer details" : "Location, pay, stage and reminders"}
                    <ChevronDown className={cn("h-4 w-4 transition-transform", more && "rotate-180")} />
                </button>

                {more && (
                    <div className="space-y-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormField label="Location">
                                <input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="Lagos, Nigeria" className={inputClass} />
                            </FormField>
                            <FormField label="Pay">
                                <input value={form.salary} onChange={(e) => set("salary", e.target.value)} placeholder="₦900k a month" className={inputClass} />
                            </FormField>
                            <FormField label="Type">
                                <select value={form.type} onChange={(e) => set("type", e.target.value)} className={inputClass}>
                                    {[...new Set(["Full-time", "Part-time", "Contract", "Freelance", "Internship", form.type])].map((t) => (
                                        <option key={t}>{t}</option>
                                    ))}
                                </select>
                            </FormField>
                            <FormField label="Stage">
                                <select value={form.status} onChange={(e) => set("status", e.target.value as Form["status"])} className={inputClass}>
                                    {STAGES.map((s) => (
                                        <option key={s} value={s}>
                                            {stageLabel[s]}
                                        </option>
                                    ))}
                                </select>
                            </FormField>
                        </div>
                        <label className="flex cursor-pointer items-center gap-3 text-base text-ink">
                            <input type="checkbox" checked={form.is_remote} onChange={(e) => set("is_remote", e.target.checked)} className="h-5 w-5 rounded accent-brand" />
                            This role is remote
                        </label>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormField label="Remind me on">
                                <input type="date" value={form.follow_up_date} onChange={(e) => set("follow_up_date", e.target.value)} className={inputClass} />
                            </FormField>
                            <FormField label="To do what?">
                                <input value={form.follow_up_note} onChange={(e) => set("follow_up_note", e.target.value)} placeholder="Ask about the timeline" className={inputClass} />
                            </FormField>
                        </div>
                    </div>
                )}
            </form>
        </Modal>
    );
}
