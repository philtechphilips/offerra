import { DraftPage } from "@/components/dashboard/WriterPages";

export default async function LetterPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <DraftPage kind="COVER_LETTER" id={id} />;
}
