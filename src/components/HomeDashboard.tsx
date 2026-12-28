"use client";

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
  onOpenPlayer,
  leaderboardLoading, leaderboardError, onReloadLeaderboard,
  syncMessage, pendingCount, onRetrySync,
}: Props) {
  const continuing = currentStep !== undefined;
  const currentLabel = continuing
    ? ["ประเมินเหตุ", "แจ้งเหตุ 1669", "ฝึกจังหวะ CPR", "ทบทวนลำดับ"][currentStep]
    : null;
  const localGame = getGameProgress(progress);
  const game = player?.xp == null ? localGame : getLevelProgress(player.xp, localGame.completedTopicCount);
  const hasProgress = progress.missionAttemptsCount > 0 || localGame.completedTopicCount > 0 || (player?.xp ?? 0) > 0;

  const lessons = [
    ["assessment","ประเมินสถานการณ์","lesson-assessment"],
    ["call1669","แจ้งเหตุ 1669","lesson-call1669"],
    ["cpr","การทำ CPR เบื้องต้น","lesson-cpr"],
    ["aed","ใช้เครื่อง AED","prom-aed-clear"],
  ] as const;
  const last = progress.lastMissionResult;
  const previous=last?.scoringVersion ? progress.history.find(entry=>entry.id!==last.id && entry.scoringVersion===last.scoringVersion && entry.playerId===last.playerId) : undefined;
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
        <p className="field-tag">ภารกิจหลัก　/　4 ช่วง · ประมาณ 5 นาที</p>
        <h1>{continuing ? <>พร้อมฝึกต่อ<br/>กันไหม?</> : <>เพื่อนล้มลงตรงหน้า<br/>คุณจะทำอย่างไร?</>}</h1>
        <p>{continuing ? 'พักไว้ช่วงที่ '+(Number(currentStep)+1)+' จาก 4' : 'ลองประเมินเหตุ แจ้ง 1669 และฝึกจังหวะ CPR'}</p>
        <button className="primary-button" onClick={onStart}>{continuing ? 'ฝึกต่อ · '+currentLabel : last ? 'ฝึกอีกครั้ง' : 'เริ่มภารกิจ'} <ArrowRight size={20}/></button>
        <small>{player ? 'ใช้โปรไฟล์ '+player.displayName : 'ฝึกได้โดยไม่ต้องเข้าสู่ระบบ'} · ไม่มีการโทรจริง</small>
      </div>
    </section>
    {review && <button className="field-review" onClick={()=>onLearn(review.item[0])}>จากผลครั้งล่าสุด ลองทบทวน{review.item[1]} ({review.score}/100) <ChevronRight/></button>}
    <div className="field-heading"><h2>คู่มือภาคสนาม</h2><span>เรียนแล้ว {localGame.completedTopicCount} / 4</span></div>
    <div className="field-lessons">{lessons.map(([id,title,cover],i)=>
      <button key={id} onClick={()=>onLearn(id)}>
        <Image src={'/images/training/'+cover+'-v1.png'} width={240} height={150} alt=""/>
        <span><small>{progress.completedTopicIds.includes(id)?'เรียนแล้ว':i===3?'บทเสริม':'บทที่ 0'+(i+1)}</small><strong>{title}</strong></span><ChevronRight size={18}/>
      </button>)}</div>
  </div>;
  return (
    <div className="home-screen">
      <h1 className="page-title">ผลของฉัน</h1>
      {!last && <button className="primary-button" onClick={onStart}>{continuing?'กลับไปฝึกต่อ':'เริ่มภารกิจแรก'} <ArrowRight/></button>}
      <section className="home-result" aria-labelledby="latest-result-title">
        {progress.lastMissionResult ? (
          <>
            <div>
              <p className="protocol-code">ผลล่าสุด</p>
              <h2 id="latest-result-title" className="section-title">
                {progress.lastMissionResult.scenarioTitle}
              </h2>
              <p className="caption">{progress.lastMissionResult.completedAt}</p>
              <p className="home-result-score mt-4">
                <span className="score-number">
                  {progress.lastMissionResult.overallScore}
                </span>
                <span className="caption">/ 100 คะแนน</span>
              </p>
              <p className="caption">{progress.lastMissionResult.scoringVersion ? 'เฉลี่ย 3 แบบฝึก · บันทึกในเครื่อง' : 'ผลจากสูตรเดิม'}</p>
            </div>
            <dl className="metric-list">
              <div>
                <dt>จังหวะกดในช่วงเป้าหมาย</dt>
                <dd>{progress.lastMissionResult.cprRhythmScore}%</dd>
              </div>
              <div>
                <dt>คะแนนดีที่สุด ({progress.lastMissionResult.scoringVersion ? 'สูตรใหม่' : 'สูตรเดิม'})</dt>
                <dd>{progress.lastMissionResult.scoringVersion ? progress.measuredBestOverallScore ?? progress.lastMissionResult.overallScore : progress.bestOverallScore}</dd>
              </div>
              <div>
                <dt>ฝึกแล้ว</dt>
                <dd>{progress.missionAttemptsCount} ครั้ง</dd>
              </div>
            </dl>
          </>
        ) : (
          <div>
            <p className="protocol-code">ผลการฝึก</p>
            <h2 id="latest-result-title" className="section-title">
              ยังไม่มีผลการฝึก
            </h2>
            <p className="caption">
              ใช้เวลาประมาณ 5 นาที แล้วระบบจะสรุปสิ่งที่ทำได้ดีและจุดที่ควรทบทวน
            </p>
          </div>
        )}
      </section>

      {last && <section className="field-history">
        <h2 className="section-title">บันทึกในเครื่องนี้</h2>
        {delta!==null && <p>{delta===0?"คะแนนเท่าครั้งก่อน":(delta>0?"เพิ่มขึ้น ":"ลดลง ")+Math.abs(delta)+" คะแนนจากครั้งก่อน"}</p>}
        {progress.history.filter(entry=>entry.playerId===last.playerId).slice(0,10).map(entry=>
          <details key={entry.id}><summary>{entry.completedAt} · {entry.overallScore}/100 {entry.scoringVersion?"":"(เกณฑ์เดิม)"}</summary>
            <p>{entry.scenarioTitle}</p>
            <p>ลำดับ {entry.skillScores.sequence} · แจ้งเหตุ {entry.callCompletenessScore} · จังหวะ {entry.cprRhythmScore}</p>
          </details>)}
        {review && <button className="secondary-button" onClick={()=>onLearn(review.item[0])}>ทบทวน{review.item[1]}</button>}
      </section>}
      {!hasProgress ? (
        <section className="game-empty-state" aria-labelledby="game-hub-title">
          <div><p className="protocol-code">ความคืบหน้า</p><h2 id="game-hub-title" className="section-title">Level 1 · 0 XP</h2><p className="caption">ฝึกภารกิจแรกแล้วคะแนนและอันดับจะปรากฏตรงนี้</p></div>
          <button className="text-button" onClick={onOpenPlayer}>โปรไฟล์ผู้เล่น (ไม่บังคับ)<ChevronRight size={18} /></button>
        </section>
      ) : <section className="game-hub" aria-labelledby="game-hub-title">
        <div className="game-progress-card">
          <div className="game-heading">
            <div>
              <p className="protocol-code">ความคืบหน้า</p>
              <h2 id="game-hub-title" className="section-title !mb-1">
                Level {game.level}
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
              : `${game.xpInLevel} / ${game.xpForNextLevel} XP ไปยัง Level ${game.level + 1}`}
          </p>
          <p className="content-meta mt-1">ฝึกจบรับ 250 XP พร้อมโบนัสจากคะแนนดีที่สุด</p>
          <details className="reference-details"><summary>ระบบ XP</summary><p className="content-meta">รับ 250 XP เมื่อจบภารกิจหลัก โบนัสคิดจากคะแนนดีที่สุด ไม่ได้ให้ซ้ำทุกครั้ง {player ? 'บันทึก XP ออนไลน์ในโปรไฟล์นี้' : 'บันทึก XP ในเครื่องนี้'} ระดับและ XP ไม่ใช่การรับรองทักษะภาคปฏิบัติ</p></details>
          {syncMessage && <p className="caption mt-2" role="status">{syncMessage}</p>}
          {pendingCount > 0 && <button className="text-button" onClick={onRetrySync}>ลองส่งคะแนนที่รออีกครั้ง ({pendingCount})</button>}
          <p className="caption mt-2">เรียนแล้ว {localGame.completedTopicCount} จาก 4 บท</p>
        </div>

        <div className="leaderboard-card">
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
            {player ? `โปรไฟล์ของ ${player.displayName}` : "โปรไฟล์ผู้เล่น (ไม่บังคับ)"}
            <ChevronRight size={18} />
          </button>
          <details className="reference-details"><summary>วิธีคิดคะแนนและจัดอันดับ</summary><p className="content-meta mt-2">คะแนนคือค่าเฉลี่ยจากลำดับช่วยเหลือ การแจ้งเหตุ และจังหวะ CPR ใช้คะแนนที่ดีที่สุดในการจัดอันดับ หากเท่ากัน ดูคะแนนจังหวะ แล้วดูจำนวนครั้งที่ฝึก</p><p className="content-meta mt-2">ไม่รวมคะแนนสูตรเดิม และไม่ใช่ผลประเมินภาคปฏิบัติ</p></details>
        </div>
      </section>}

    </div>
  );
}
