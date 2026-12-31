import { DraftPage } from "@/components/dashboard/WriterPages";

export default async function ProposalPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <DraftPage kind="PROPOSAL" id={id} />;
}
