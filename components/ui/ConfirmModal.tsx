"use client";

import { ConfirmDialog } from "@/components/dashboard/Modal";

/** The older name for ConfirmDialog, kept for the pages that use it. */
export function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    confirmLabel = "Delete",
    isLoading = false,
}: {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmLabel?: string;
    isLoading?: boolean;
    tone?: "danger" | "primary";
}) {
    return <ConfirmDialog open={isOpen} onClose={onClose} onConfirm={onConfirm} title={title} body={description} confirm={confirmLabel} busy={isLoading} />;
}
