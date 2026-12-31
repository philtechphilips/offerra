"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import api from "@/app/lib/api";
import type { CvRecord } from "@/app/lib/cv";

/** The user's CVs: the ones they uploaded, and the copies tailored to a job. */
export function useCvs() {
    const [cvs, setCvs] = useState<CvRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    const reload = useCallback(async () => {
        try {
            const res = await api.get("/cv");
            const list: CvRecord[] = Array.isArray(res.data?.cvs) ? res.data.cvs : [];
            setCvs(list);
            setFailed(false);
            return list;
        } catch {
            setFailed(true);
            return [];
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        reload();
    }, [reload]);

    const masters = useMemo(() => cvs.filter((c) => !c.is_tailored), [cvs]);
    const tailored = useMemo(() => cvs.filter((c) => c.is_tailored), [cvs]);
    const main = masters.find((c) => c.is_active) ?? masters[0] ?? cvs.find((c) => c.is_active) ?? cvs[0] ?? null;

    return { cvs, masters, tailored, main, loading, failed, reload, setCvs };
}
