"use client";

import { useEffect } from "react";

export function EasterEgg() {
  useEffect(() => {
    if (typeof window !== "undefined") {
      console.log("Enterprise CRM Dashboard by Ayman Dakir (@aymandakir)");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

