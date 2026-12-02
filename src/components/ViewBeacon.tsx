"use client";
import { useEffect } from "react";

// Tells the server a person viewed this listing (once per listing per browsing session).
export default function ViewBeacon({ listingId }: { listingId: string }) {
  useEffect(() => {
    const k = `ttm_viewed_${listingId}`;
    try {
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, "1");
    } catch {
      /* private mode: still count once per page load */
    }
    fetch(`/api/listings/${listingId}/view`, { method: "POST", keepalive: true }).catch(() => {});
  }, [listingId]);
  return null;
}
