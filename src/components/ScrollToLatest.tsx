"use client";
import { useEffect } from "react";

// Opens a conversation scrolled to the newest message, like a chat app.
export default function ScrollToLatest({ count }: { count: number }) {
  useEffect(() => {
    document.getElementById("latest")?.scrollIntoView({ block: "end" });
  }, [count]);
  return <div id="latest" className="h-px scroll-mb-28" aria-hidden />;
}
