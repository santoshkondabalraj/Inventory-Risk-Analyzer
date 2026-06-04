import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zepto Inventory Risk Analyst",
  description: "AI-powered inventory health and promotional impact analysis for Zepto SKUs",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-full flex flex-col">{children}</body>
    </html>
  );
}
