import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OmniDimension — Dispatch Call Dashboard",
  description:
    "Dispatch outbound AI voice calls via OmniDimension with per-call context, languages, and post-call actions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
