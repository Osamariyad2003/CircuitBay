import type { Metadata } from "next";
import { Inter, Cairo, Geist } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { ClerkSyncProvider } from "@/components/providers/clerk-sync";
import "./globals.css";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CircuitBay — Electronics & PC Hardware",
    template: "%s | CircuitBay",
  },
  description:
    "Jordan's premier destination for electronics, PC components, and custom builds.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className={cn("antialiased", inter.variable, cairo.variable, "font-sans", geist.variable)} suppressHydrationWarning>
      <body className="min-h-dvh flex flex-col font-sans" suppressHydrationWarning>
        <ClerkProvider>
          <ClerkSyncProvider>
            {children}
          </ClerkSyncProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
