import type { Metadata } from "next";
import { apiAbsoluteUrl } from "@/app/lib/apiOrigin";
import { PublicProfile } from "@/components/profile/PublicProfile";

type Props = { params: Promise<{ username: string }> };

/** A shared link should show the person's name, not "Offerra". */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { username } = await params;
    try {
        const res = await fetch(apiAbsoluteUrl(`/api/u/${encodeURIComponent(username)}`), { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(2500), cache: "no-store" });
        const { user, cv } = await res.json();
        const title = [user.name, user.professional_headline].filter(Boolean).join(", ");
        const description = String(cv?.summary ?? "").slice(0, 180) || `${user.name}’s work, projects and skills.`;
        return { title: { absolute: title }, description, openGraph: { title, description, type: "profile" }, twitter: { title, description } };
    } catch {
        return { title: "Profile" };
    }
}

export default async function PublicProfilePage({ params }: Props) {
    const { username } = await params;
    return <PublicProfile username={username} />;
}
