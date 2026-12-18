import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KinQuest - Property Management Software",
  description: "Free property management software for landlords",
};

// node-cron is for long-lived Node servers only. On Vercel use /api/cron/* routes.
if (
  typeof window === "undefined" &&
  process.env.VERCEL !== "1" &&
  process.env.ENABLE_NODE_CRON === "true"
) {
  void import("@/lib/scheduled-jobs").then(({ initializeScheduledJobs }) => {
    initializeScheduledJobs();
  });
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
