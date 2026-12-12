import type { Metadata, Viewport } from "next";
import { Lato, Montserrat } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const lato = Lato({
  variable: "--font-lato",
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  display: 'swap',
});

// Montserrat is a variable font. Listing every static weight makes Turbopack
// emit a Google font query it cannot resolve ("queries have exactly one entry").
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: 'swap',
});

export const preferredRegion = 'pdx1'

export const metadata: Metadata = {
  metadataBase: new URL("https://www.neurochiro.co"),
  title: "NeuroChiro | Find a Nervous System Chiropractor Near You",
  description: "Free directory of verified nervous system chiropractors. Search by city or ZIP, compare doctors, and request an appointment online.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/logo-mark.png", sizes: "32x32", type: "image/png" },
      { url: "/logo-mark.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [
      { url: "/logo-mark.png", sizes: "64x64", type: "image/png" },
    ],
  },
  openGraph: {
    title: "NeuroChiro | Find a Nervous System Chiropractor Near You",
    description: "Free directory of verified nervous system chiropractors. Search by city or ZIP, compare doctors, and request an appointment online.",
    url: "https://www.neurochiro.co",
    siteName: "NeuroChiro",
    images: [
      {
        url: "/logo.png",
        width: 1000,
        height: 1000,
        alt: "NeuroChiro",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "NeuroChiro | Find a Nervous System Chiropractor Near You",
    description: "Free directory of verified nervous system chiropractors. Search by city or ZIP, compare doctors, and request an appointment online.",
    images: ["/logo.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NeuroChiro",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0B1118",
  interactiveWidget: "resizes-content",
};

import { RegionProvider } from "@/context/RegionContext";
import { UserPreferencesProvider } from "@/context/UserPreferencesContext";
import LazyOverlays from "@/components/layout/LazyOverlays";
import RecoveryRedirect from "@/components/auth/RecoveryRedirect";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "name": "NeuroChiro",
        "url": "https://www.neurochiro.co",
        "logo": "https://www.neurochiro.co/logo.png",
        "sameAs": [
          "https://facebook.com/neurochiro",
          "https://www.instagram.com/neurochirodirectory",
          "https://twitter.com/neurochiro",
          "https://www.linkedin.com/company/neurochiro"
        ],
        "description": "Free directory of verified nervous system chiropractors."
      },
      {
        "@type": "WebSite",
        "name": "NeuroChiro",
        "url": "https://www.neurochiro.co",
        "potentialAction": {
          "@type": "SearchAction",
          "target": "https://www.neurochiro.co/directory?location={search_term_string}",
          "query-input": "required name=search_term_string"
        }
      }
    ]
  };

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://gddapefwrmucimpdhjrz.supabase.co" />
        <link rel="preconnect" href="https://api.mapbox.com" />
        <link rel="preconnect" href="https://events.mapbox.com" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body
        className={`${lato.variable} ${montserrat.variable} antialiased font-body bg-neuro-cream text-neuro-black`}
      >
        <RegionProvider>
          <UserPreferencesProvider>
            <RecoveryRedirect />
            {children}
            <LazyOverlays />
          </UserPreferencesProvider>
        </RegionProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{})}`
          }}
        />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
