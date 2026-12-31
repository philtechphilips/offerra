import { Closing } from "@/components/landing/Closing";
import { Details } from "@/components/landing/Details";
import { FAQ } from "@/components/landing/FAQ";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { Navbar } from "@/components/landing/Navbar";
import { OneJob } from "@/components/landing/OneJob";
import { Overview } from "@/components/landing/Overview";
import { Practice } from "@/components/landing/Practice";
import { Pricing } from "@/components/landing/Pricing";
import { Testimonials } from "@/components/landing/Testimonials";

export default function Home() {
    return (
        <div className="min-h-screen bg-white">
            <Navbar />
            <main>
                <Hero />
                <Overview />
                <OneJob />
                <Practice />
                <Details />
                <Testimonials />
                <Pricing />
                <FAQ />
                <Closing />
            </main>
            <Footer />
        </div>
    );
}
