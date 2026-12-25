"use client";

import { useState } from "react";

export function ShareButton() {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copyLink}
      className="rounded-sm border border-hairline px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-cream hover:border-cream/40"
    >
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}
