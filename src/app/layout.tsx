import type { Metadata } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Fulcrum — College Affordability Rescue & Multi-Pathway Optimizer",
  description:
    "Turn unaffordable college aid packages into concrete, mathematically optimal degree pathways. Powered live by the GradBuddy HiGHS solver.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${ibmPlexMono.variable}`}>
      <body className="antialiased bg-[var(--bg-canvas)] text-[var(--ink-primary)] selection:bg-[#1D4ED8]/15 selection:text-[#0C2340]">
        {children}
      </body>
    </html>
  );
}
