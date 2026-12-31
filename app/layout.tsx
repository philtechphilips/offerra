import type { Metadata, Viewport } from "next";
import "./fonts.css";
import "./globals.css";
import "./motion.css";

export const viewport: Viewport = {
  themeColor: "#2350F0",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://offerra.click"),
  title: {
    default: "Offerra | From first click to signed offer",
    template: "%s | Offerra"
  },
  description: "Offerra saves every job you look at, tailors your CV for each role and gets you ready for the interview. Free during beta.",
  keywords: ["job tracking", "AI career assistant", "resume optimizer", "interview coach", "automated job applications", "career management", "Offerra"],
  authors: [{ name: "Offerra AI" }],
  creator: "Offerra AI",
  publisher: "Offerra AI",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://offerra.click",
    siteName: "Offerra",
    title: "Offerra | From first click to signed offer",
    description: "Save jobs in one click, fit your CV to each role and walk into the interview prepared.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Offerra - Intelligent Job Tracking Dashboard",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Offerra | From first click to signed offer",
    description: "Save jobs in one click, fit your CV to each role and walk into the interview prepared.",
    images: ["/og-image.png"],
    creator: "@offerra_ai",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
  verification: {
    google: "wcbzgVdh-7GAVTelACLLebn8a8ep9QlXsv4usGEgSOU",
  },
  alternates: {
    canonical: "./",
  },
};

import { Toaster } from "sonner";
import { MotionPreferences, ScrollReveal } from "@/components/ScrollReveal";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="preload" href="/fonts/rethink-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/geist-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body
        className="antialiased font-sans"
        suppressHydrationWarning
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              "name": "Offerra",
              "operatingSystem": "Web",
              "applicationCategory": "BusinessApplication",
              "description": "Save jobs, fit your CV to each role and prepare for interviews in one place.",
              "offers": {
                "@type": "Offer",
                "price": "0",
                "priceCurrency": "USD"
              }
            })
          }}
        />
        {/* Without JavaScript nothing would reveal, so show it all. */}
        <noscript>
          <style>{`[data-reveal],[data-reveal-group]>*{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {/* Bottom right, clear of the buttons that live along the top. */}
        <Toaster
          position="bottom-right"
          toastOptions={{
            classNames: {
              toast: "!rounded-2xl !border-0 !bg-night !px-5 !py-4 !font-sans !text-white !shadow-none",
              title: "!text-[15px] !font-medium !leading-[22px]",
              description: "!text-[15px] !leading-[22px] !text-white/75",
              success: "[&_[data-icon]]:!text-[#7BE0A3]",
              error: "[&_[data-icon]]:!text-[#FF9B7A]",
              actionButton: "!h-8 !rounded-lg !bg-white/15 !px-3 !text-[15px] !font-medium !text-white",
            },
          }}
        />
        <ScrollReveal />
        <MotionPreferences>{children}</MotionPreferences>
      </body>
    </html>
  );
}
