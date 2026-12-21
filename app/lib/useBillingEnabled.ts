"use client";

import { useEffect, useState } from "react";
import api from "@/app/lib/api";

let request: Promise<boolean> | null = null;

/**
 * Whether paid billing is switched on (false means the free beta).
 * null while loading. Asked once per page load and shared between components.
 */
export function useBillingEnabled() {
    const [enabled, setEnabled] = useState<boolean | null>(null);

    useEffect(() => {
        let alive = true;
        request ??= api
            .get("/settings/billing-status")
            .then((res) => Boolean(res.data?.billing_enabled))
            .catch(() => {
                request = null;
                return false;
            });
        request.then((value) => alive && setEnabled(value));
        return () => {
            alive = false;
        };
    }, []);

    return enabled;
}
