"use client";

import { useEffect, useState } from "react";

function formatRemaining(target: number, now: number): string {
  const delta = Math.max(0, target - now);
  const days = Math.floor(delta / 86_400_000);
  const hours = Math.floor((delta % 86_400_000) / 3_600_000);
  const minutes = Math.floor((delta % 3_600_000) / 60_000);
  const seconds = Math.floor((delta % 60_000) / 1000);
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  return `${hours}h ${minutes}m ${seconds}s`;
}

export function Countdown({ iso, label }: { iso: string; label: string }) {
  const target = new Date(iso).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (Number.isNaN(target)) return null;
  if (target <= now) {
    return (
      <p className="font-mono text-xs text-onsale">
        {label}: on sale now
      </p>
    );
  }

  return (
    <p className="font-mono text-xs text-onsale">
      {label}: {formatRemaining(target, now)}
    </p>
  );
}
