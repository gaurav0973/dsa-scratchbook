import type { Metadata, Viewport } from "next";
import { Caveat, Instrument_Serif, Space_Mono, Geist } from "next/font/google";
import { bookConfig } from "@/book.config";
import { SITE, siteDescription as description, siteName as name } from "@/lib/seo";
import "./globals.css";

const hand = Caveat({ variable: "--font-hand", subsets: ["latin"], weight: ["500", "700"] });
const serif = Instrument_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const mono = Space_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "700"] });
const sans = Geist({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `${name}: handwritten notes and solutions`, template: `%s | ${name}` },
  description,
  authors: [{ name: bookConfig.owner, url: SITE }],
  applicationName: name,
  appleWebApp: { title: bookConfig.title },
  openGraph: { title: name, description, siteName: name, url: "/", type: "website" },
  twitter: { card: "summary_large_image", title: name, description },
};

export const viewport: Viewport = {
  themeColor: "#48342a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${hand.variable} ${serif.variable} ${mono.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
