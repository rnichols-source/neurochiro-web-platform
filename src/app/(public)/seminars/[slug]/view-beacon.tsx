"use client";

import { useEffect } from "react";

/** Sends one view per browser session for the host's post-event report. */
export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `nc_seminar_view_${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* private mode: still count once per load */
    }
    fetch("/api/seminars/view", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug }), keepalive: true }).catch(() => {});
  }, [slug]);
  return null;
}
