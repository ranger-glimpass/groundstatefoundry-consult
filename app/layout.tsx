import type { Metadata, Viewport } from "next";
import { Sora, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";
import { BUBBLES_REPO, GITHUB_ORG, NEARFIELD_REPO } from "@/lib/products";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono-gs",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const DESCRIPTION =
  "Ground State Foundry is a research lab for voice AI, simulation and AI agents. Our models hear and speak on real calls: Nearfield isolates the caller's voice, Audio Upscaler restores phone-line audio, and Ant Flash changes an accent live, all in real time on a CPU.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Ground State Foundry · AI research lab",
    template: "%s · Ground State Foundry",
  },
  description: DESCRIPTION,
  applicationName: SITE.name,
  keywords: [
    "Lisn",
    "AI customer agent",
    "AI voice agent",
    "Arabic voice AI",
    "website AI guide",
    "agent simulation",
    "real-time call translation",
    "live speech translation",
    "Bubbles",
    "open source agent IDE",
    "Claude Code agents",
    "AI research lab",
    "Nearfield",
    "voice isolation",
    "evolutionary search",
    "Ground State Foundry",
  ],
  authors: [{ name: "Ground State Foundry", url: SITE.url }],
  creator: "Ground State Foundry",
  publisher: "Ground State Foundry",
  category: "technology",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    url: SITE.url,
    locale: "en_US",
    title: "Ground State Foundry · AI research lab",
    description: DESCRIPTION,
    images: [{ url: "/groundstate-logo.png", width: 1254, height: 1254, alt: "Ground State Foundry" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ground State Foundry · AI research lab",
    description: DESCRIPTION,
    images: ["/groundstate-logo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE.url}/#organization`,
  name: SITE.name,
  url: SITE.url,
  image: `${SITE.url}/groundstate-logo.png`,
  logo: `${SITE.url}/groundstate-logo.png`,
  description: DESCRIPTION,
  email: SITE.email,
  sameAs: [SITE.linkedin, GITHUB_ORG],
  legalName: SITE.legalName,
  identifier: { "@type": "PropertyValue", name: "Meydan Free Zone licence number", value: SITE.licence },
  areaServed: ["AE", "Worldwide"],
  address: {
    "@type": "PostalAddress",
    streetAddress: `${SITE.address.line1}, ${SITE.address.line2}`,
    addressLocality: "Dubai",
    addressRegion: "Dubai",
    addressCountry: "AE",
  },
  founder: SITE.founders.map((f) => ({
    "@type": "Person",
    name: f.fullName,
    jobTitle: f.role,
    url: f.linkedin,
    sameAs: [f.linkedin],
  })),
  owns: [
    {
      "@type": "SoftwareApplication",
      name: "Lisn",
      applicationCategory: "BusinessApplication",
      description: "An AI that talks to your customers on your website by voice or chat, in English and Arabic, with phone lines next.",
      url: `${SITE.url}/products/lisn`,
    },
    {
      "@type": "SoftwareApplication",
      name: "Call Translate",
      applicationCategory: "BusinessApplication",
      description: "Live speech-to-speech translation between support agents and customers in more than 70 languages, built on Google's Gemini Live Translate.",
      url: `${SITE.url}/products/call-translate`,
    },
    {
      "@type": "SoftwareSourceCode",
      name: "Bubbles",
      description: "Open-source terminal tool for running fleets of AI coding agents.",
      codeRepository: BUBBLES_REPO,
      license: "https://opensource.org/licenses/MIT",
      programmingLanguage: "Go",
    },
    {
      "@type": "SoftwareSourceCode",
      name: "Nearfield",
      description: "Open-source real-time caller voice isolation for voice agents.",
      codeRepository: NEARFIELD_REPO,
      license: "https://opensource.org/licenses/Apache-2.0",
      programmingLanguage: "Python",
    },
  ],
  knowsAbout: [
    "Artificial Intelligence",
    "Applied AI Research",
    "Voice AI",
    "Large Language Models",
    "AI Agents",
    "Agent Simulation",
    "Conversational AI",
    "Multi-agent Systems",
    "Evolutionary Computation",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sora.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        {children}
      </body>
    </html>
  );
}
