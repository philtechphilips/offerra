import { LegalPage, LegalSection } from "@/components/landing/LegalPage";

export default function PrivacyPage() {
    return (
        <LegalPage
            chip="Legal"
            title="Privacy Policy"
            date="Last updated: March 20, 2026"
            cta={{
                title: "Questions about your privacy?",
                body: "If you have any concerns about your privacy at Offerra, please reach out.",
                href: "/contact",
                label: "Contact us",
            }}
        >
            <LegalSection title="1. Information We Collect">
                <p>
                    We collect information you provide directly to us when you create an account, such as your name, email address,
                    and professional details. We also collect data from your interactions with our AI tools to improve the quality
                    of your resume and cover letter generations.
                </p>
            </LegalSection>

            <LegalSection title="2. How We Use Your Data">
                <p>Your data is used exclusively to power the Offerra experience. This includes:</p>
                <ul className="list-disc space-y-2 pl-6 marker:text-ink-4">
                    <li>Personalizing AI-generated content for your job applications.</li>
                    <li>Syncing your career progress across devices.</li>
                    <li>Communicating critical updates about your account.</li>
                    <li>Improving our machine learning models (de-identified data).</li>
                </ul>
            </LegalSection>

            <LegalSection title="3. Data Security & Storage">
                <p>
                    We implement industry-standard security measures to protect your information. Your data is stored on secure,
                    encrypted servers and is never sold to third-party advertisers. We believe your career journey is private.
                </p>
            </LegalSection>

            <LegalSection title="4. Your Rights">
                <p>
                    You have the right to access, export, or delete your data at any time through your dashboard settings.
                    If you choose to delete your account, all personal identifiers will be permanently removed from our systems.
                </p>
            </LegalSection>
        </LegalPage>
    );
}
