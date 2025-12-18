"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AnalyticsClient() {
  const router = useRouter();
  
  useEffect(() => {
    // Redirect to org-scoped analytics
    router.replace("/dashboard");
  }, [router]);

  return null;
}
