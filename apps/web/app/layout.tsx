import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const sora = Sora({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Ridon — Move freely. Ride safely.", template: "%s · Ridon" },
  description:
    "Ridon is Africa's AI-assisted mobility & delivery super-app: ride-hailing with fare bidding, women's safety mode, multi-modal transport, and Mobile Money.",
  manifest: "/manifest.webmanifest",
  applicationName: "Ridon",
  appleWebApp: { capable: true, title: "Ridon", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#5538EE" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1117" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sora.variable} ${inter.variable}`}>
      <body className="font-sans">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
