"use client";

import { useEffect } from "react";

export function EasterEgg() {
  useEffect(() => {
    if (typeof window !== "undefined") {
      // eslint-disable-next-line no-console
      console.log("Enterprise CRM Dashboard by Ayman Dakir (@aymandakir)");
    }
  }, []);

  return null;
}

