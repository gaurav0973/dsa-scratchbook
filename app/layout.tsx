import type { Metadata, Viewport } from "next";
import { Caveat, Instrument_Serif, Space_Mono, Geist } from "next/font/google";
import { bookConfig } from "@/book.config";
import "./globals.css";

const hand = Caveat({ variable: "--font-hand", subsets: ["latin"], weight: ["500", "700"] });
const serif = Instrument_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const mono = Space_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "700"] });
const sans = Geist({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: `${bookConfig.owner}'s ${bookConfig.title}`,
  description: "A digital scratchbook of DSA problems, handwritten notes and solutions.",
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
