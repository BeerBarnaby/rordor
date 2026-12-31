"use client";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { LearningVideo } from "@/types";
import { AppDialog } from "./AppDialog";
import { useMediaPreference } from "./MediaPreferences";

function VideoContent({ video, onClose }: { video: LearningVideo; onClose: () => void }) {
  const { allowed, save, error } = useMediaPreference();
  const [once, setOnce] = useState(false);
  return <>
    {(allowed || once) && <div className="aspect-video bg-black">
      <iframe className="w-full h-full border-0"
        src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0`}
        title={video.title} allow="encrypted-media; picture-in-picture" allowFullScreen />
    </div>}
    <div className="dialog-body page-stack">
      <p>{video.description}</p>
      <p className="caption">ที่มา: {video.provider}</p>
      {!allowed && !once ? <>
        <p>เมื่อเปิดวิดีโอ Google อาจได้รับที่อยู่ IP และข้อมูลอุปกรณ์ รวมถึงเก็บข้อมูลในเบราว์เซอร์ คุณอ่านบทเรียนต่อได้โดยไม่เปิดวิดีโอ</p>
        <a className="policy-link" href="/policies#cookies" target="_blank" rel="noopener noreferrer">ดูการตั้งค่าคุกกี้และวิดีโอ</a>
        <div className="media-actions">
          <button type="button" className="secondary-button" onClick={() => setOnce(true)}>เปิดครั้งนี้</button>
          <button type="button" className="secondary-button" onClick={() => save(true)}>อนุญาตและจำไว้</button>
        </div>
        <button className="text-button" onClick={onClose}>กลับไปอ่านบทเรียน</button>
      </> : <button className="text-button" onClick={() => {
        setOnce(false);
        if (allowed) save(false);
      }}>{allowed ? "ปิดวิดีโอและยกเลิกการอนุญาต" : "ปิดวิดีโอ"}</button>}
      {error && <p role="alert">บันทึกตัวเลือกไม่ได้ โปรดตรวจการตั้งค่าเบราว์เซอร์</p>}
      <a href={`https://www.youtube.com/watch?v=${video.youtubeId}`} target="_blank"
        rel="noopener noreferrer" className="text-button">เปิดใน YouTube <ExternalLink size={20} /></a>
    </div>
  </>;
}

export function YouTubeModal({ video, onClose }: { video: LearningVideo | null; onClose: () => void }) {
  return <AppDialog open={!!video} onClose={onClose} title={video?.title || "วิดีโอประกอบ"}>
    {video && <VideoContent key={video.youtubeId} video={video} onClose={onClose} />}
  </AppDialog>;
}
