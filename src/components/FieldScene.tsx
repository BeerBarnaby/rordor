"use client";

import { getImageProps } from "next/image";
import { useEffect, useId, useRef } from "react";
import styles from "./Companion.module.css";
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
    <Companion />
  </div>
}

function Companion() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const figure = useRef<SVGSVGElement>(null);
  const { props } = getImageProps({ src: "/images/training/prom-companion-home-v1.png", width: 400, height: 600, alt: "" });
  useEffect(() => {
    const node = figure.current;
    if (!node || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      node.dataset.paused = String(!entry.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const sprite = "#" + id + "-art";
  return <svg className={styles.figure} ref={figure} viewBox="0 0 400 600" focusable="false">
    <defs>
      <image id={id+"-art"} width="400" height="600" href={props.src} />
      <clipPath id={id+"-legs"}><path d="M0 300H400V600H0Z"/></clipPath>
      <clipPath id={id+"-upper"}><path d="M0 0H400V186H284V245L275 253L254 277L230 308H0Z"/></clipPath>
      <clipPath id={id+"-hand"}><path d="M295 182H400V270H331L312 254L306 232Z"/></clipPath>
      <clipPath id={id+"-eyes"}><ellipse cx="173" cy="133" rx="15" ry="15"/><ellipse cx="222" cy="128" rx="12" ry="15"/></clipPath>
    </defs>
    <use href={sprite} clipPath={"url(#"+id+"-legs)"}/>
    <g className={styles.breath}>
      <use href={sprite} clipPath={"url(#"+id+"-upper)"}/>
      <g fill="#fddab8">
        <ellipse cx="173" cy="133" rx="15.6" ry="15.6"/>
        <ellipse cx="222" cy="128" rx="12.6" ry="15.6"/>
      </g>
      <g className={styles.eyes}><use href={sprite} clipPath={"url(#"+id+"-eyes)"}/></g>
      <path className={styles.lids} d="M162 137Q173 126 184 135 M214 132Q222 122 230 130" fill="none" stroke="#180f0c" strokeWidth="3.3" strokeLinecap="round"/>
      <path d="M251 272Q260 256 274 248L285 260Q294 278 278 288Q267 293 251 272Z" fill="#fddbb9" stroke="#100d0b" strokeWidth="3.6"/>
      <g className={styles.arm}>
        <path d="M266 265Q280 252 314 236L325 255Q292 287 276 289Q264 289 259 280" stroke="#100d0b" strokeWidth="3.6" fill="#fddbb9"/>
        <path d="M258 276Q266 258 280 260L275 287Q265 286 258 276" fill="#fddbb9"/>
        <g className={styles.hand}>
          <use href={sprite} clipPath={"url(#"+id+"-hand)"}/>
        </g>
      </g>
    </g>
  </svg>
}
