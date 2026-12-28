import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoDM Studio — Instagram Auto-DM Automation",
  description:
    "Manage Instagram Comment-to-DM, Story Reply, and DM keyword automations using the official Meta Instagram API.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        {children}
      </body>
    </html>
  );
}
