"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12
// PUBLIC ANALYTICS PAGE - No authentication required

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PublicAnalyticsPage() {
  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-16">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-[rgba(255,255,255,0.7)] hover:text-[#FFFFFF] transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight mb-4">Analytics</h1>
        <p className="text-[rgba(255,255,255,0.7)] mb-8">
          Deep dive into your sales metrics and performance. This is a demo page - full functionality available after signup.
        </p>
        <div className="rounded-2xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] backdrop-blur-sm p-8 text-center">
          <p className="text-[rgba(255,255,255,0.7)]">Analytics dashboard coming soon</p>
        </div>
      </div>
    </div>
  );
}
