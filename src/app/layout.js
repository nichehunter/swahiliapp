import "leaflet/dist/leaflet.css";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "@/styles/common/notification.css";
import "@/styles/common/skeleton.css";
import "@/styles/utils.css";

import { NotificationProvider } from "@/components/common/notification/NotificationProvider";

const siteUrl = "https://swahiliexpi.co.tz";

const siteName = "SwahiliExpi";

const siteTitle =
  "SwahiliExpi - Discover Events, Places & Experiences in Tanzania";

const siteDescription =
  "Discover upcoming events, festivals, entertainment, tourism destinations, facilities and exciting experiences across Tanzania and Zanzibar with SwahiliExpi. Explore places, find events near you and experience Tanzania like never before.";

export const metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: siteTitle,
    template: "%s | SwahiliExpi",
  },

  description: siteDescription,

  applicationName: siteName,

  authors: [
    {
      name: siteName,
      url: siteUrl,
    },
  ],

  creator: siteName,
  publisher: siteName,

  category: "Travel, Tourism, Events and Entertainment",

  formatDetection: {
    email: false,
    address: false,
    telephone: false,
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

  openGraph: {
    type: "website",

    locale: "en_TZ",

    url: siteUrl,

    siteName: siteName,

    title: siteTitle,

    description: siteDescription,

    images: [
      {
        url: "/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "SwahiliExpi - Discover Tanzania",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",

    title: siteTitle,

    description: siteDescription,

    images: ["/images/og-image.jpg"],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ff7a00",
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",

  "@id": `${siteUrl}/#website`,

  name: siteName,

  alternateName: ["Swahili Expi"],

  url: siteUrl,

  description: siteDescription,

  publisher: {
    "@id": `${siteUrl}/#organization`,
  },
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",

  "@id": `${siteUrl}/#organization`,

  name: siteName,

  alternateName: "Swahili Expi",

  url: siteUrl,

  description: siteDescription,

  logo: {
    "@type": "ImageObject",
    url: `${siteUrl}/images/logo.png`,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([websiteSchema, organizationSchema]).replace(
              /</g,
              "\\u003c",
            ),
          }}
        />

        <NotificationProvider>{children}</NotificationProvider>
      </body>
    </html>
  );
}
