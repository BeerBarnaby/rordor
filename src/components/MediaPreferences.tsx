"use client";

import { useState, useSyncExternalStore } from "react";

const key = "nong_prom_youtube_v1";
const change = "prom-media-change";
function read() {
  try { return localStorage.getItem(key) === "allow"; }
  catch { return false; }
}
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(change, update);
  window.addEventListener("pageshow", update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(change, update);
    window.removeEventListener("pageshow", update);
  };
}
export function useMediaPreference() {
  const allowed = useSyncExternalStore(subscribe, read, () => false);
  const [error, setError] = useState(false);
  function save(value: boolean) {
    try {
      if (value) localStorage.setItem(key, "allow");
      else localStorage.removeItem(key);
      window.dispatchEvent(new Event(change));
      setError(false);
    } catch { setError(true); }
  }
  return { allowed, save, error };
}

export function MediaPreferences() {
  const { allowed, save, error } = useMediaPreference();
  return <div className="media-choice">
    <strong role="status">{allowed ? "เปิดวิดีโอเมื่อเลือกดูได้ทันที" : "ถามทุกครั้งก่อนโหลด YouTube"}</strong>
    <button type="button" className="secondary-button" onClick={() => save(!allowed)}>
      {allowed ? "ยกเลิกการอนุญาต" : "อนุญาต YouTube ในเบราว์เซอร์นี้"}
    </button>
    {error && <p role="alert">เปลี่ยนค่าไม่ได้ โปรดตรวจการตั้งค่าข้อมูลเว็บไซต์ในเบราว์เซอร์</p>}
  </div>;
}
