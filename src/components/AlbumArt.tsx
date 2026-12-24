"use client";

import { useState } from "react";

export function AlbumArt({
  src,
  alt,
  color,
  className = "",
}: {
  src: string;
  alt: string;
  color: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center ${className}`}
        style={{ background: color }}
        role="img"
        aria-label={alt}
      >
        <span className="h-[42%] w-[42%] rounded-full border border-white/20 bg-black/35 shadow-[inset_0_0_0_10px_rgba(0,0,0,0.35)]" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={`block h-full w-full object-cover object-center ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
