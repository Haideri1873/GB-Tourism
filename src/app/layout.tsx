import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Fraunces, Caveat } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/components/MotionPrimitives";
import { PublicShell } from "@/components/PublicShell";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "ExploreGB — Discover the Beauty of Gilgit-Baltistan",
  description:
    "Explore Gilgit-Baltistan destinations, book trusted mountain hotels, and find tour packages across Skardu, Hunza, Khaplu, Gilgit, Passu, and Astore.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${fraunces.variable} ${caveat.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#f7f9f7] text-[#0f241d]"
      >
        <MotionProvider>
          <PublicShell>{children}</PublicShell>
        </MotionProvider>
      </body>
    </html>
  );
}
