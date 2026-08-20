"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const refreshInterval = 5 * 60 * 1000;

export default function LiveRefresh() {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };

    const interval = window.setInterval(refresh, refreshInterval);
    return () => window.clearInterval(interval);
  }, [router]);

  return null;
}
