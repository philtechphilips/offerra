import { LegalPage, LegalSection } from "@/components/landing/LegalPage";

export default function TermsPage() {
    return (
        <LegalPage
            chip="Legal"
            title="Terms of Service"
            date="Effective date: March 20, 2026"
            cta={{
                title: "Questions about these terms?",
                body: "Send us a message and we'll get back to you.",
                href: "/contact",
                label: "Contact us",
            }}
        >
            <LegalSection title="1. Acceptance of Terms">
                <p>
                    By accessing or using Offerra AI, you agree to be bound by these Terms of Service and all applicable laws.
                    If you do not agree, please do not use our platform. We built Offerra to empower candidates, and we expect
                    all users to use our tools responsibly.
                </p>
            </LegalSection>

            <LegalSection title="2. Subscription & Credits">
                <p>
                    We offer both a free tier and various paid subscription plans that grant you &quot;Offerra Credits&quot; for AI generation.
                    Credits are consumed upon successful generation of career documents. Payments are handled via our secure billing
                    partners, and any disputes should be raised within 30 days of purchase.
                </p>
            </LegalSection>

            <LegalSection title="3. Proper Use of AI">
                <p>
                    You are responsible for any information generated using Offerra. While our AI is designed to be highly accurate,
                    we encourage you to review all outputs before sending them to employers. Usage for spam, deceptive practices,
                    or illegal activities is strictly prohibited and will result in account termination.
                </p>
            </LegalSection>

            <LegalSection title="4. Intellectual Property">
                <p>
                    Offerra AI owns the core technology and designs. However, any content you generate using our tools (such as your
                    resumes or cover letters) belongs to you. We do not claim ownership over your professional achievements or
                    personal documents.
                </p>
            </LegalSection>
        </LegalPage>
    );
}
