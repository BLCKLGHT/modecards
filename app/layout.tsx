import type { Metadata, Viewport } from "next";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://mode-cards.app"),
  title: {
    default: "Mode Cards",
    template: "%s · Mode Cards",
  },
  description: "Choose the mode. Commit to one job. Stay with it.",
  applicationName: "Mode Cards",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Mode Cards",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: "Mode Cards",
    description: "Choose the mode. Do the job.",
    type: "website",
    images: [{ url: "/og.png", width: 1733, height: 907, alt: "Mode Cards — Choose the mode. Do the job." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mode Cards",
    description: "Choose the mode. Do the job.",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#F7F7F5",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
