import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Enterprise CRM Dashboard | AI-Powered Sales Intelligence",
  description: "Transform your sales pipeline with AI-driven CRM. Multi-tenant platform with real-time collaboration, AI lead scoring, and powerful analytics. Built for modern sales teams.",
  authors: [{ name: "Ayman Dakir", url: "https://github.com/aymandakir" }],
  keywords: ["CRM", "Sales", "AI", "Lead Scoring", "Pipeline Management", "Sales Analytics"],
  openGraph: {
    title: "Enterprise CRM Dashboard | AI-Powered Sales Intelligence",
    description: "Transform your sales pipeline with AI-driven CRM. Multi-tenant platform with real-time collaboration.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </head>
      <body className="antialiased bg-[#000000] text-[#FFFFFF]">
        {children}
      </body>
    </html>
  );
}
