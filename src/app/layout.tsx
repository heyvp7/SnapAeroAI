import type { Metadata, Viewport } from "next";
import { PwaRegister } from "@/components/PwaRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: "SnapAeroAI — Urban Air Quality Assistant",
  description:
    "Snap room photos to get prioritized indoor air quality tasks alongside live outdoor AQI ventilation advice.",
  applicationName: "SnapAeroAI",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SnapAeroAI",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#006591",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#faf8ff] text-[#131b2e] antialiased selection:bg-[#0ea5e9]/20 selection:text-[#003751]">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
