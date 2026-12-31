"use client";
import {isSupabaseConfigured} from "@/lib/supabase/client";

import { ArrowRight, Check, ChevronRight, Trophy } from "lucide-react";
import { FieldScene } from "./FieldScene";
import Image from 'next/image';
import { LeaderboardEntry, PlayerProfile, UserProgress } from "@/types";
import { getGameProgress, getLevelProgress } from "@/lib/gameProgress";

const steps = [
  { title: "ลำดับการช่วยเหลือ", detail: "ฝึกช่วยเหลือตามลำดับ" },
  { title: "แจ้งเหตุ 1669", detail: "ฝึกแจ้งเหตุ 1669" },
  { title: "ฝึกจังหวะ CPR", detail: "ฝึกจังหวะกดหน้าอก 100–120 ครั้ง/นาที" },
];

export function TrainingSteps({ current = -1 }: { current?: number }) {
  const safeCurrent = Math.min(Math.max(current, 0), steps.length - 1);

  return (
    <div className="simulation-progress" aria-label="ความคืบหน้าการฝึก">
      <div className="progress-heading">
        <strong>{steps[safeCurrent].title}</strong>
        <span className="progress-count">
          {String(safeCurrent + 1).padStart(2, "0")} / 03
        </span>
      </div>
      <ol>
        {steps.map((step, index) => (
          <li
            key={step.title}
            aria-current={index === safeCurrent ? "step" : undefined}
            data-complete={index < safeCurrent}
          >
            <span className="progress-marker" aria-hidden="true">
              {index < safeCurrent ? <Check /> : index + 1}
            </span>
            <span className="progress-label">{step.title}</span>
            <span className="sr-only">{index < safeCurrent ? " เสร็จแล้ว" : ""}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

interface Props {
  progress: UserProgress;
  results: boolean;
  onLearn: (topic: string) => void;
  onStart: () => void;
  currentStep?: number;
  leaderboard: LeaderboardEntry[];
  player: PlayerProfile | null;
  onOpenPlayer: () => void;
  onAbout?: () => void;
  leaderboardLoading: boolean;
  leaderboardError: string;
  onReloadLeaderboard: () => void;
  syncMessage: string;
  pendingCount: number;
  onRetrySync: () => void;
}

export function HomeDashboard({
  progress,
  results,
  onLearn,
  onStart,
  currentStep,
  leaderboard,
  player,
  onOpenPlayer, onAbout,
  leaderboardLoading, leaderboardError, onReloadLeaderboard,
  syncMessage, pendingCount, onRetrySync,
}: Props) {
  const continuing = currentStep !== undefined;
  const currentLabel = continuing
    ? ["ประเมินเหตุ", "แจ้งเหตุ 1669", "ฝึกจังหวะ CPR", "ทบทวนลำดับ"][currentStep]
    : null;
  const localGame = getGameProgress(progress);
  const game = player?.xp == null ? localGame : getLevelProgress(player.xp, localGame.completedTopicCount);


  const lessons = [
    ["assessment","ประเมินสถานการณ์","lesson-assessment"],
    ["call1669","แจ้งเหตุ 1669","lesson-call1669"],
    ["cpr","การทำ CPR เบื้องต้น","lesson-cpr"],
    ["aed","ใช้เครื่อง AED","prom-aed-clear"],
  ] as const;
  const readCount = lessons.filter(([id])=>progress.completedTopicIds.includes(id)).length;
  const records = progress.history.filter(item => (item.playerId ?? null) === (player?.id ?? null));
  const last = records[0];
  const hasProgress = Boolean(last || player?.xp || pendingCount || syncMessage);
  const previous=last?.scoringVersion ? records.find(entry=>entry.id!==last.id && entry.scoringVersion===last.scoringVersion && entry.playerId===last.playerId) : undefined;
  const delta=previous && last ? last.overallScore-previous.overallScore : null;
  const review = last?.scoringVersion ? [
    {score:last.skillScores.sequence, item:lessons[0]},
    {score:last.callCompletenessScore, item:lessons[1]},
    {score:last.cprRhythmScore, item:lessons[2]},
  ].sort((a,b)=>a.score-b.score)[0] : null;
  if (!results) return <div className="field-home">
    <section className="field-hero">
      <FieldScene />
      <div className="field-copy">
        <h1>{continuing ? <>พร้อมฝึกต่อ<br/>กันไหม?</> : <>เพื่อนล้มลงตรงหน้า<br/>คุณจะทำอย่างไร?</>}</h1>
        <p>{continuing ? 'พักไว้ช่วงที่ '+(Number(currentStep)+1)+' จาก 4' : <>ลองประเมินเหตุ แจ้ง 1669 <span className="keep-phrase">และฝึกจังหวะ CPR</span></>}</p>
        <button className="primary-button" onClick={onStart}>{continuing ? 'ฝึกต่อ · '+currentLabel : last ? 'ฝึกอีกครั้ง' : 'เริ่มภารกิจ'} <ArrowRight size={20}/></button>
        {player && <small>ใช้โปรไฟล์ {player.displayName}</small>}
      </div>
    </section>
    {review && <button className="field-review" onClick={()=>onLearn(review.item[0])}>จากผลครั้งล่าสุด ลองทบทวนบทเรียน · {review.item[1]} ({review.score}/100) <ChevronRight/></button>}
    <div className="field-heading"><h2>คู่มือภาคสนาม</h2><div className="read-summary">
        <span>เรียนแล้ว {readCount} / {lessons.length}</span>
        <div className="read-meter" aria-hidden="true">{lessons.map(([id])=>
          <i key={id} data-read={progress.completedTopicIds.includes(id)}/>
        )}</div>
      </div></div>
    <div className="field-lessons">{lessons.map(([id,title,cover],i)=>
      <button key={id} onClick={()=>onLearn(id)}>
        <Image src={'/images/training/'+cover+'-v1.png'} width={240} height={150} alt=""/>
        <span><small>{i===3?'บทเสริม':'บทที่ 0'+(i+1)}{progress.completedTopicIds.includes(id) && <span className="read-mark"><Check size={14} aria-hidden/> เรียนแล้ว</span>}</small><strong>{title}</strong></span><ChevronRight size={18} aria-hidden/>
      </button>)}</div>
    {onAbout && <footer className="field-footer">
      <span>หน่วยฝึก นศท. มทบ. 37</span>
      <button type="button" onClick={onAbout}>เกี่ยวกับโครงการ <ChevronRight size={16} aria-hidden/></button>
      <nav className="policy-links" aria-label="ข้อมูลและนโยบาย">
        <a href="/policies#cookies">คุกกี้และวิดีโอ</a>
        <a href="/policies#privacy">นโยบายความเป็นส่วนตัว</a>
        <a href="/policies#terms">ข้อกำหนดการให้บริการ</a>
        <a href="/policies#licenses">ใบอนุญาต</a>
        <a href="/policies#community">แนวทางปฏิบัติของชุมชน</a>
      </nav>
    </footer>}
  </div>;
  const comparable = records.filter(item=>item.scoringVersion===last?.scoringVersion);
  const best = Math.max(0,...comparable.map(item=>item.overallScore));
  return (
    <div className="training-journal">
      <h1>ผลของฉัน</h1>
      {!last ? <section className="journal-start">
        <div className="journal-art" aria-hidden="true">
          <svg viewBox="0 0 240 148" fill="none">
            <circle cx="118" cy="82" r="65" fill="#e7efdf"/>
            <path d="M9 103Q13 61 77 79T211 55" stroke="#73917b" strokeWidth="2" strokeDasharray="3 6" strokeLinecap="round"/>
            <circle cx="10" cy="101" r="5" fill="#fff" stroke="#51705a" strokeWidth="3"/>
            <path d="M212 56s-12-11-12-19a12 12 0 1 1 24 0c0 8-12 19-12 19" fill="#b83b29"/>
            <circle cx="212" cy="37" r="4" fill="white"/>
            <path d="M48 27l3 10 10 3-10 3-3 10-3-10-10-3 10-3zM184 99l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="#dfa438"/>
            <ellipse cx="118" cy="143" rx="49" ry="4" fill="#c9d6c3"/>
          </svg>
          <Image src="/images/training/prom-companion-home-v1.png" width={128} height={192} alt="" />
        </div>
        <div>
          <h2>{continuing ? "ยังฝึกไม่จบ" : player?.xp ? "ยังไม่มีผลในเครื่องนี้" : "ยังไม่มีผลการฝึก"}</h2>
          <p>{continuing ? "พักไว้ที่ช่วง "+(Number(currentStep)+1)+" จาก 4 · "+currentLabel : "เมื่อจบภารกิจ คุณจะเห็นคะแนนแต่ละทักษะและจุดที่ควรฝึกซ้ำที่นี่"}</p>
          <button className="primary-button" onClick={onStart}>{continuing ? "กลับไปฝึกต่อ" : player?.xp ? "เริ่มภารกิจ" : "เริ่มภารกิจแรก"}<ArrowRight size={19} aria-hidden/></button>
          <small>{continuing ? "ฝึกครบแล้วจะเห็นผลที่นี่" : "ใช้เวลาประมาณ 5 นาที"}{!player && " · ไม่ต้องเข้าสู่ระบบ"}</small>
        </div>
      </section> : <>
        <section className="journal-latest">
          <div><span>ครั้งล่าสุด · {last.completedAt}</span>
            <h2>{last.scenarioTitle}</h2>
            <p>{last.scoringVersion ? "คะแนนรวม 3 ทักษะ" : "คะแนนตามเกณฑ์เดิม"}</p>
          </div>
          <div className="journal-total"><strong>{last.overallScore}</strong> / 100</div>
          {previous && last && <details className="skill-change">
            <summary>เปรียบเทียบทีละทักษะ</summary>
            <p className="caption">ครั้งก่อน → ครั้งนี้ · เต็ม 100 คะแนน</p>
            <p>แจ้งเหตุ 1669 <b>{previous.callCompletenessScore} → {last.callCompletenessScore}</b></p>
            <p>จังหวะ CPR <b>{previous.cprRhythmScore} → {last.cprRhythmScore}</b></p>
            <p>เรียงลำดับ <b>{previous.skillScores?.sequence ?? "–"} → {last.skillScores?.sequence ?? "–"}</b></p>
          </details>}
          {delta!==null && <p>{delta===0?"เท่าครั้งก่อน":(delta>0?"เพิ่มขึ้น ":"ลดลง ")+Math.abs(delta)+" คะแนนจากครั้งก่อน"}</p>}
        </section>
        <section className="journal-skills">
          <h2>ผลแยกตามทักษะ</h2>
          {[last.skillScores.sequence,last.callCompletenessScore,last.cprRhythmScore].map((score,i)=>
            <div key={i}><div><span>{steps[i].title}</span><strong>{typeof score==="number"?score+"%":"ไม่มีข้อมูล"}</strong></div>
              <div className="journal-track" aria-hidden><span style={{width:Math.min(100,Math.max(0,Number(score)||0))+"%"}} /></div>
            </div>)}
          {review && <button className="text-button" onClick={()=>onLearn(review.item[0])}>ทบทวนบทเรียน · {review.item[1]} <ChevronRight size={18}/></button>}
          <button className="primary-button" onClick={onStart}>{continuing?"กลับไปฝึกต่อ":"ฝึกอีกครั้ง"}<ArrowRight size={19}/></button>
        </section>
        <section className="journal-history">
          <h2>ประวัติในเครื่องนี้</h2>
          <p>สูงสุด {best}/100 จาก {comparable.length} ครั้งที่ใช้เกณฑ์เดียวกัน</p>
          {records.map((entry,index)=>
            <details key={entry.id}><summary>{entry.completedAt} · {entry.overallScore}/100 {index===0?"· ล่าสุด":""}</summary>
              <p>{entry.scenarioTitle} {!entry.scoringVersion && "(เกณฑ์เดิม)"}</p>
              <p>ลำดับ {entry.skillScores.sequence ?? "–"} · แจ้งเหตุ {entry.callCompletenessScore ?? "–"} · จังหวะ {entry.cprRhythmScore ?? "–"}</p>
            </details>)}
        </section>
      </>}
      {!last && !hasProgress && localGame.completedTopicCount>0 && <p className="journal-read">เรียนแล้ว {localGame.completedTopicCount} จาก 4 บท</p>}
      {hasProgress && <section className="game-hub" aria-labelledby="game-hub-title">
        <div className="game-progress-card">
          <div className="game-heading">
            <div>
              <p className="protocol-code">ความคืบหน้า</p>
              <h2 id="game-hub-title" className="section-title !mb-1">
                ระดับ {game.level}
              </h2>
            </div>
          </div>
          <div
            className="xp-track"
            role="progressbar"
            aria-label="ความคืบหน้าไปยังเลเวลถัดไป"
            aria-valuemin={0}
            aria-valuemax={game.xpForNextLevel}
            aria-valuenow={game.xpInLevel}
          >
            <span style={{ width: `${(game.xpInLevel / game.xpForNextLevel) * 100}%` }} />
          </div>
          <p className="content-meta mt-2">
            {game.level === 10
              ? "ถึงเลเวลสูงสุดแล้ว"
              : `${game.xpInLevel} / ${game.xpForNextLevel} XP ไปยังระดับ ${game.level + 1}`}
          </p>
          <p className="content-meta mt-1">ฝึกจบรับ 250 XP พร้อมโบนัสจากคะแนนดีที่สุด</p>
          <details className="reference-details"><summary>ระบบ XP</summary><p className="content-meta">รับ 250 XP เมื่อจบภารกิจหลัก โบนัสคิดจากคะแนนดีที่สุด ไม่ได้ให้ซ้ำทุกครั้ง {player ? 'บันทึก XP ออนไลน์ในโปรไฟล์นี้' : 'บันทึก XP ในเครื่องนี้'} ระดับและ XP ไม่ใช่การรับรองทักษะภาคปฏิบัติ</p></details>
          {syncMessage && <p className="caption mt-2" role="status">{syncMessage}</p>}
          {pendingCount > 0 && <button className="text-button" onClick={onRetrySync}>ลองส่งคะแนนที่รออีกครั้ง ({pendingCount})</button>}
          <p className="caption mt-2">เรียนแล้ว {localGame.completedTopicCount} จาก 4 บท</p>
        </div>

        {isSupabaseConfigured() ? <div className="leaderboard-card">
          <div className="game-heading">
            <div>
              <h2 className="section-title !mb-1">อันดับผู้ฝึก</h2>
            </div>
            <Trophy className="leaderboard-trophy" aria-hidden="true" />
          </div>
          <p className="caption mt-2">เรียงตามคะแนนการฝึกสูงสุด</p>
          {leaderboardLoading ? <p className="caption" role="status">กำลังโหลดอันดับ…</p> : leaderboardError ? <div><p className="caption" role="status">{leaderboardError}</p><button className="text-button" onClick={onReloadLeaderboard}>โหลดอันดับอีกครั้ง</button></div> : leaderboard.length > 0 ? (
            <ol className="leaderboard-list">
              {leaderboard.slice(0, 5).map((entry, index) => (
                <li key={`${entry.rank}-${entry.displayName}-${index}`}>
                  <span className="leaderboard-rank">#{entry.rank}</span>
                  <span>
                    <strong>{entry.displayName}</strong>
                    <small>Level {entry.level} · ฝึก {entry.attemptsCount} ครั้ง</small>
                  </span>
                  <b>{entry.bestScore}</b>
                </li>
              ))}
            </ol>
          ) : (
            <p className="caption leaderboard-empty">
              ยังไม่มีผู้ส่งคะแนนในหมวดนี้
            </p>
          )}
          <button className="text-button" onClick={onOpenPlayer}>
            {player ? `โปรไฟล์ของ ${player.displayName}` : "เข้าสู่ระบบหรือสร้างโปรไฟล์"}
            <ChevronRight size={18} />
          </button>
          <details className="reference-details"><summary>วิธีคิดคะแนนและจัดอันดับ</summary><p className="content-meta mt-2">คะแนนคือค่าเฉลี่ยจากลำดับช่วยเหลือ การแจ้งเหตุ และจังหวะ CPR ใช้คะแนนที่ดีที่สุดในการจัดอันดับ หากเท่ากัน ดูคะแนนจังหวะ แล้วดูจำนวนครั้งที่ฝึก</p><p className="content-meta mt-2">ไม่รวมคะแนนสูตรเดิม และไม่ใช่ผลประเมินภาคปฏิบัติ</p></details>
        </div> : <p className="caption">ผลฝึกเก็บในเบราว์เซอร์นี้เท่านั้น เวอร์ชันนี้ยังไม่เชื่อมอันดับออนไลน์</p>}
      </section>}

    </div>
  );
}
