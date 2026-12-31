"use client";

import { FormEvent, useEffect, useState } from "react";
import { LayoutDashboard, LogOut, MessageSquareText, ShieldCheck, Trophy } from "lucide-react";
import { AppDialog } from "./AppDialog";
import type { PlayerProfile } from "@/types";
import {
  loginPlayer,
  logoutPlayer,
  registerPlayer,
  getAdminAccess,
} from "@/lib/player";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { SatisfactionSurvey } from "./SatisfactionSurvey";
import { SchoolField } from "./SchoolField";

type Mode = "register" | "login";

export function PlayerModal({
  open,
  onClose,
  player,
  onPlayerChange,
}: {
  open: boolean;
  onClose: () => void;
  player: PlayerProfile | null;
  onPlayerChange: (player: PlayerProfile | null) => void;
}) {
  const [mode, setMode] = useState<Mode>("register");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [trainingYear, setTrainingYear] = useState("1");
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showSurvey, setShowSurvey] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const configured = isSupabaseConfigured();

  useEffect(() => {
    let active = true;
    if (!player) return;
    void getAdminAccess().then((allowed) => {
      if (active) setIsAdmin(allowed);
    });
    return () => { active = false; };
  }, [player]);

  function handleClose() {
    setPin("");
    setStatus("");
    setSubmitting(false);
    setShowSurvey(false);
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setStatus("");
    try {
      const session =
        mode === "register"
          ? await registerPlayer(phone, displayName, pin, schoolName.trim(), trainingYear)
          : await loginPlayer(phone, pin);
      onPlayerChange(session.profile);
      setStatus(`พร้อมแล้ว ${session.profile.displayName} คะแนนครั้งต่อไปจะขึ้นลีดเดอร์บอร์ด`);
      setPin("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "เกิดข้อผิดพลาด กรุณาลองใหม่");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    setSubmitting(true);
    await logoutPlayer();
    onPlayerChange(null);
    setStatus("ออกจากโปรไฟล์บนเครื่องนี้แล้ว ยังฝึกโดยไม่ลงชื่อเข้าใช้ได้");
    setSubmitting(false);
  }

  return (
    <AppDialog open={open} onClose={handleClose} title="โปรไฟล์ผู้เล่น">
      <div className="dialog-body page-stack player-dialog">
        {player ? (
          <>
            <section className="player-summary">
              <span className="player-level-mark" aria-hidden="true">
                <Trophy />
              </span>
              <div>
                <p className="protocol-code">พร้อมขึ้นอันดับ</p>
                <h3 className="section-title !mb-1">{player.displayName}</h3>
                <p className="caption">
                  {player.rank ? `อันดับปัจจุบัน #${player.rank}` : "ทำภารกิจแรกเพื่อขึ้นลีดเดอร์บอร์ด"}
                </p>
                {player.schoolName && <p className="caption">{player.trainingYear ? `ชั้นปีที่ ${player.trainingYear}` : "บุคคลทั่วไป / อื่น ๆ"} · {player.schoolName}</p>}
              </div>
            </section>
            <dl className="player-stats">
              <div><dt>คะแนนดีที่สุด</dt><dd>{player.bestScore}</dd></div>
              <div><dt>จังหวะ CPR</dt><dd>{player.bestRhythmScore}%</dd></div>
              <div><dt>ภารกิจตามเกณฑ์ล่าสุด</dt><dd>{player.measuredAttemptsCount ?? 0}</dd></div>
            </dl>
            <p className="caption">{player.xp ?? 0} XP · รวมภารกิจเก่าและใหม่ {player.attemptsCount} ครั้ง · อันดับใช้ผลจากสูตรคะแนนล่าสุด</p>
            <p className="notice">
              <strong>การเข้าสู่ระบบเป็นทางเลือก</strong>
              ออกจากโปรไฟล์แล้วก็ยังเรียนและฝึกแบบ Guest ได้ คะแนนในเครื่องจะไม่หาย
            </p>
            {isAdmin && (
              <a className="primary-button" href="/admin">
                <LayoutDashboard size={18} /> เปิดหลังบ้าน
              </a>
            )}
            <button className="secondary-button" type="button" onClick={() => setShowSurvey((current) => !current)}>
              <MessageSquareText size={18} /> {showSurvey ? "ซ่อนแบบประเมิน" : "ประเมินน้องพร้อม"}
            </button>
            {showSurvey && <SatisfactionSurvey isLoggedIn onLogin={() => undefined} />}
            <button
              className="secondary-button"
              disabled={submitting}
              onClick={handleLogout}
            >
              <LogOut size={18} /> ออกจากโปรไฟล์บนเครื่องนี้
            </button>
          </>
        ) : (
          <>
            <section>
              <p className="protocol-code">สมัครได้ตามต้องการ</p>
              <h3 className="page-title">เก็บคะแนนข้ามเครื่อง</h3>
              <p className="caption mt-2">
                ใช้ชื่อเล่น เบอร์โทร และ PIN ที่ตั้งเอง ไม่มีอีเมลและไม่มี SMS
              </p>
            </section>
            <div className="auth-mode" role="group" aria-label="เลือกรูปแบบโปรไฟล์">
              <button
                aria-pressed={mode === "register"}
                onClick={() => { setMode("register"); setStatus(""); }}
              >
                สร้างโปรไฟล์
              </button>
              <button
                aria-pressed={mode === "login"}
                onClick={() => { setMode("login"); setStatus(""); }}
              >
                มีโปรไฟล์แล้ว
              </button>
            </div>
            {configured ? (
              <form className="player-form" onSubmit={handleSubmit}>
                <p className="caption">ชื่อเล่นและคะแนนอาจแสดงในตารางอันดับ ควรใช้ชื่อที่ระบุตัวคุณไม่ได้ อ่าน{" "}
                  <a className="policy-link" target="_blank" rel="noopener noreferrer" href="/policies#privacy">นโยบายความเป็นส่วนตัว</a> และ{" "}
                  <a className="policy-link" target="_blank" rel="noopener noreferrer" href="/policies#terms">ข้อกำหนดการให้บริการ</a>
                </p>
                {mode === "register" && (
                  <label>
                    <span>ชื่อที่แสดงในตารางอันดับ</span>
                    <input
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      minLength={2}
                      maxLength={24}
                      autoComplete="nickname"
                      placeholder="เช่น นศท. ทำดี ใส่ใจ"
                      required
                    />
                  </label>
                )}
                {mode === "register" && (
                  <div className="profile-school-grid">
                    <label>
                      <span>ชั้นปี</span>
                      <select value={trainingYear} onChange={(event) => setTrainingYear(event.target.value)} required>
                        {[1, 2, 3, 4, 5].map((year) => <option value={year} key={year}>ชั้นปีที่ {year}</option>)}
                        <option value="0">บุคคลทั่วไป / อื่น ๆ</option>
                      </select>
                    </label>
                    <SchoolField value={schoolName} onChange={setSchoolName} />
                  </div>
                )}
                <label>
                  <span>เบอร์โทร</span>
                  <input
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="08x xxx xxxx"
                    required
                  />
                </label>
                <label>
                  <span>PIN ที่ตั้งเอง 4–8 หลัก</span>
                  <input
                    type="password"
                    value={pin}
                    onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 8))}
                    inputMode="numeric"
                    autoComplete="off"
                    pattern="[0-9]{4,8}"
                    placeholder="••••"
                    required
                  />
                </label>
                <p className="content-meta">
                  PIN ถูกแฮชก่อนเก็บและเบอร์โทรจะไม่แสดงต่อผู้อื่น ระบบนี้ไม่ยืนยันเจ้าของเบอร์ ไม่สามารถกู้ PIN ได้ และเซสชันจะหมดอายุภายใน 7 วัน
                </p>
                <button className="primary-button" disabled={submitting}>
                  <ShieldCheck size={18} />
                  {submitting
                    ? "กำลังเชื่อมต่อ..."
                    : mode === "register"
                      ? "สร้างโปรไฟล์และเก็บคะแนน"
                      : "เข้าสู่โปรไฟล์"}
                </button>
              </form>
            ) : (
              <p className="notice">
                <strong>ยังเล่นแบบ Guest ได้ตามปกติ</strong>
                ระบบคะแนนออนไลน์กำลังเตรียมใช้งาน
              </p>
            )}
          </>
        )}
        {status && <p className="feedback-panel" role="status">{status}</p>}
        <button className="text-button" onClick={handleClose}>กลับไปฝึก</button>
      </div>
    </AppDialog>
  );
}
