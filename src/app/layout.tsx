import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { JetBrains_Mono, Newsreader, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Last Encore · Europe classic-rock gig board",
  description:
    "European tour status and reunion watch for eleven classic-rock acts. Free, cited, no accounts.",
  openGraph: {
    title: "The Last Encore · Europe classic-rock gig board",
    description:
      "European tour status and reunion watch for eleven classic-rock acts. Free, cited, no accounts.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${newsreader.variable} ${sourceSans.variable} ${jetbrains.variable} antialiased`}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
