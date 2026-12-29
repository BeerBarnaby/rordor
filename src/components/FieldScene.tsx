"use client";

import Image from "next/image";
import type { PointerEvent } from "react";

function follow(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse" || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  const scene = event.currentTarget;
  const rect = scene.getBoundingClientRect();
  scene.style.setProperty("--pan", ((event.clientX - rect.left) / rect.width - .5) * 14 + "px");
}

export function FieldScene() {
  return <div className="field-scene" aria-hidden="true" onPointerMove={follow}
    onPointerLeave={event=>event.currentTarget.style.removeProperty("--pan")}>
    <div className="field-landscape" />
    <svg className="field-birds" viewBox="0 0 76 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M2 15 Q9 14 12 20 Q15 13 22 12"/>
      <path d="M32 5 Q39 4 42 10 Q45 3 52 2"/>
      <path d="M52 25 Q57 24 60 29 Q63 24 69 23"/>
    </svg>
    <Image src="/images/training/prom-companion-home-v1.png" alt="" width={320} height={480} loading="eager"/>
  </div>
}
