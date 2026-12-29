"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Incident, IncidentPicture, type SceneReport } from "@/features/mission/Incident";
import { ROTC_CPR_STEPS } from "@/data/rotcProtocol";
import { MissionMenu } from '@/components/MissionMenu';
import { MobileContainer } from "@/components/MobileContainer";
import { HomeDashboard } from "@/components/HomeDashboard";
import { AboutModal } from "@/components/AboutModal";
import { PlayerModal } from "@/components/PlayerModal";
import { LearningCenter } from "@/features/learning/LearningCenter";
import { SequenceGame } from "@/features/mission/SequenceGame";
import { EmergencyCallSimulation } from "@/features/emergency-call/EmergencyCallSimulation";
import { CPRGame } from "@/features/cpr/CPRGame";
import { AEDPractice } from '@/features/aed/AEDPractice';
import { AppDialog } from '@/components/AppDialog';
import { AfterActionReview } from "@/features/debrief/AfterActionReview";
import { ProgressService } from "@/lib/progress";
import { measuredMissionScore } from "@/lib/aedTraining";
import { enqueueAttempt } from '@/lib/attemptOutbox';
import { useAttemptSync } from '@/lib/useAttemptSync';
import {
  MissionResult,
  UserProgress,
  SkillScores,
  TimelineEntry,
  LeaderboardEntry,
  PlayerProfile,
} from "@/types";
import { ArrowRight } from "lucide-react";
import { SimulationNotice } from "@/components/TrainingUI";
import { PostMissionSurvey, shouldOfferPostMissionSurvey } from "@/components/PostMissionSurvey";
import { SCENARIO_VARIANTS } from "@/data/scenarios";
import {
  getLeaderboard,
  restorePlayerSession,
} from "@/lib/player";

type TabType = "home" | "learn" | "mission" | "results" | "about";
type MissionPhase =
  "opening" | "scene" | "sequence" | "call1669" | "cpr" | "debrief";

function subscribeProgress(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("training-progress", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("training-progress", callback);
  };
}
function progressSnapshot() {
  return ProgressService.snapshot();
}
export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [isAboutOpen, setIsAboutOpen] = useState<boolean>(false);
  const [isPlayerOpen, setIsPlayerOpen] = useState<boolean>(false);
  const [drill,setDrill] = useState<"assessment"|"call1669"|"cpr"|null>(null);
  const [practiceScore,setPracticeScore] = useState<number|null>(null);
  const [standaloneAED, setStandaloneAED] = useState(false);
  const [missionMenu, setMissionMenu] = useState(false);
  const [lessonVisit, setLessonVisit] = useState(0);
  const [learningTopic, setLearningTopic] = useState<string | null>(null);
  const [exitConfirmation, setExitConfirmation] = useState(false);
  const [player, setPlayer] = useState<PlayerProfile | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardError, setLeaderboardError] = useState('');
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardRefresh, setLeaderboardRefresh] = useState(0);
  const [queueWarning, setQueueWarning] = useState('');
  const [offerPostMissionSurvey, setOfferPostMissionSurvey] = useState(false);
  const savedProgress = useSyncExternalStore(
    subscribeProgress,
    progressSnapshot,
    () => null,
  );
  const userProgress: UserProgress = React.useMemo(() => {
    return ProgressService.parseProgress(savedProgress);
  }, [savedProgress]);

  // Mission State
  const [missionPhase, setMissionPhase] = useState<MissionPhase>("opening");
  const [sceneReport,setSceneReport] = useState<SceneReport|null>(null);
  const [rhythm,setRhythm] = useState({score:0,bpm:0});
  const [callScore, setCallScore] = useState<number>(0);
  const [collectedMistakes, setCollectedMistakes] = useState<string[]>([]);
  const [startTimeMs, setStartTimeMs] = useState<number>(0);
  const [currentResult, setCurrentResult] = useState<MissionResult | null>(
    null,
  );
  const [attemptKey, setAttemptKey] = useState(0);
  const actualTimeline = useRef<TimelineEntry[]>([]);
  const missionOwner = useRef<string | undefined>(undefined);
  function recordEvent(title: string, isSuccess: boolean, note?: string) {
    const elapsed = Math.max(0, Math.round((Date.now() - startTimeMs) / 1000));
    actualTimeline.current.push({ timestamp: `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`, title, isSuccess, note });
  }
  const [locationIndex,setLocationIndex]=useState(0);
  const scenario=SCENARIO_VARIANTS[locationIndex];
  const inProgress = startTimeMs > 0 && missionPhase !== "debrief";
  const playerId = player?.id;
  const onlineSync = useAttemptSync(playerId, (updated) => {
    setPlayer(updated);
    setLeaderboardLoading(true);
    setLeaderboardRefresh(value => value + 1);
  });
  const focusMode = activeTab === "mission" && !missionMenu && (inProgress || standaloneAED || Boolean(drill));
  const continueTraining = () => {
    setMissionMenu(false);
    setStandaloneAED(false);
    if (inProgress) setActiveTab("mission");
    else handleStartMission();
  };
  function startDrill(id:"assessment"|"call1669"|"cpr"){
    setStandaloneAED(false);
    setDrill(id);
    setPracticeScore(null);
    setMissionMenu(false);
    setActiveTab("mission");
  }
  const startAEDMission = () => {
    setMissionMenu(false);
    setStandaloneAED(true);
    setActiveTab('mission');
  };

  useEffect(() => {
    document.getElementById("main-content")?.focus({preventScroll:true});
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [activeTab, missionPhase, drill, practiceScore, missionMenu, lessonVisit, standaloneAED]);

  useEffect(() => {
    let active = true;
    const restore = () => restorePlayerSession().then(
      (session) => {
        if (!active) return;
        setPlayer(session?.profile ?? null);
      },
    ).catch(() => { /* Guest training stays available when the network fails. */ });
    void restore();
    window.addEventListener('online', restore);
    return () => {
      active = false;
      window.removeEventListener('online', restore);
    };
  }, []);

  useEffect(() => {
    let active = true;
    getLeaderboard().then(entries => {
      if (active) { setLeaderboard(entries); setLeaderboardError(''); }
    }).catch(() => {
      if (active) { setLeaderboard([]); setLeaderboardError('ยังโหลดอันดับออนไลน์ไม่ได้ ลองใหม่ได้ โดยยังฝึกต่อได้ตามปกติ'); }
    }).finally(() => { if (active) setLeaderboardLoading(false); });
    return () => { active = false; };
  }, [leaderboardRefresh]);

  const handleStartMission = () => {
    missionOwner.current = player?.id;
    setQueueWarning('');
    setMissionMenu(false);
    setStandaloneAED(false);
    setActiveTab("mission");
    if(attemptKey>0)setLocationIndex(i=>(i+1)%SCENARIO_VARIANTS.length);
    setAttemptKey((previous) => previous + 1);
    setMissionPhase("opening");
    setSceneReport(null);
    setRhythm({score:0,bpm:0});
    setCallScore(0);
    setCollectedMistakes([]);
    actualTimeline.current = [];
    setStartTimeMs(Date.now());
  };

  const handleSequenceComplete = (score: number, mistakes: string[]) => {
    recordEvent('จบแบบฝึกจัดลำดับ', score >= 80);
    finishMainMission(rhythm.score, rhythm.bpm, score, mistakes);
  };

  const handleCallComplete = (score: number, mistakes: string[]) => {
    recordEvent('จบการแจ้งเหตุจำลอง 1669', score >= 80, `ข้อมูลครบ ${score}%`);
    setCallScore(score);
    if (mistakes.length > 0) {
      setCollectedMistakes((prev) => [...prev, ...mistakes]);
    }
    setMissionPhase("cpr");
  };

  const handleCprComplete = (rhythmScore: number, avgBpm: number) => {
    recordEvent('จบการฝึกจังหวะด้วยการแตะ', rhythmScore >= 70, `จังหวะเฉลี่ย ${avgBpm} ครั้ง/นาที`);
    setRhythm({score:rhythmScore,bpm:avgBpm});
    setMissionPhase("sequence");
  };

  const finishMainMission = (rhythmScore: number, avgBpm: number, sequenceScore: number, sequenceMistakes: string[]) => {

    // Build Final Mission Result & Save Progress
    const totalTimeSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimeMs) / 1000),
    );

    const skillScores: SkillScores = {
      assessment: null,
      sequence: sequenceScore,
      cprRhythm: rhythmScore,
      call1669: callScore,
      aed: null,
      responseTime: null,
    };

    const overallScore = measuredMissionScore(sequenceScore, callScore, rhythmScore);

    const timeline = [...actualTimeline.current];

    const result: MissionResult = {
      playerId: missionOwner.current,
      scoringVersion: 'measured-v2',
      id: `mission_${Date.now()}`,
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      completedAt: new Date().toLocaleDateString("th-TH"),
      totalTimeSeconds,
      overallScore,
      skillScores,
      timeline,
      cprAverageBpm: avgBpm,
      cprRhythmScore: rhythmScore,
      callCompletenessScore: callScore,
      mistakes: [...collectedMistakes, ...sequenceMistakes],
    };

    setCurrentResult(result);
    setOfferPostMissionSurvey(shouldOfferPostMissionSurvey(userProgress.missionAttemptsCount));
    ProgressService.recordMissionResult(result);
    if (!ProgressService.isPersisted()) setQueueWarning('เบราว์เซอร์บันทึกผลไม่ได้ ผลอยู่เฉพาะหน้านี้ อย่าปิดหน้าจนกว่าจะเก็บผลได้');
    if (result.playerId) {
      const queued = enqueueAttempt(result);
      if (!queued.queued) setQueueWarning('ผลยังอยู่ในหน้านี้ แต่ยังเข้าคิวออนไลน์ไม่ได้ กรุณาตรวจเวลาและจำนวนผลที่รอส่ง');
      else if (!queued.durable) setQueueWarning('เบราว์เซอร์บันทึกคิวไม่ได้ อย่าปิดหน้านี้ก่อนส่งคะแนนสำเร็จ');
    }
    setMissionPhase("debrief");
  };

  return (
    <MobileContainer
      activeTab={activeTab}
      onTabChange={(tab) => {
        if (tab === "about") {
          setIsAboutOpen(true);
        } else if (tab === "mission") {
          setMissionMenu(true);
          setActiveTab('mission');
        } else {
          if (tab === 'learn') { setLearningTopic(null); setLessonVisit(n=>n+1); }
          setActiveTab(tab);
        }
      }}
      onOpenAbout={() => setIsAboutOpen(true)}
      onOpenPlayer={() => setIsPlayerOpen(true)}
      playerName={player?.displayName}
      focusMode={focusMode}
      trainingTone={standaloneAED ? "aed" : "standard"}
      onExitTraining={() => {window.speechSynthesis?.cancel();setExitConfirmation(true)}}
    >
      {/* 1. HOME TAB */}
      {(activeTab === "home" || activeTab === "results") && (
        <HomeDashboard
          progress={userProgress}
          results={activeTab === "results"}
          onLearn={(topic) => { setLearningTopic(topic); setActiveTab("learn"); }}
          onStart={continueTraining}
          leaderboard={leaderboard}
          player={player}
          onOpenPlayer={() => setIsPlayerOpen(true)}
          leaderboardLoading={leaderboardLoading}
          leaderboardError={leaderboardError}
          onReloadLeaderboard={() => { setLeaderboardLoading(true); setLeaderboardRefresh(value => value + 1); }}
          syncMessage={queueWarning || onlineSync.status.message}
          pendingCount={onlineSync.pendingCount}
          onRetrySync={onlineSync.retry}
          currentStep={
            inProgress
              ? Math.max(
                  0,
                  ["scene", "call1669", "cpr", "sequence"].indexOf(missionPhase),
                )
              : undefined
          }
        />
      )}

      {/* 2. LEARN TAB */}
      {activeTab === "learn" && (
        <LearningCenter onDrill={startDrill} key={lessonVisit + (learningTopic ?? "index")} progress={userProgress} initialTopic={learningTopic} onStartMission={continueTraining} onPracticeAED={startAEDMission} />
      )}

      {/* 3. MISSION TAB / FLOW */}
      {activeTab === 'mission' && missionMenu && <MissionMenu continuing={inProgress} onMain={continueTraining} onAED={startAEDMission} onDrill={startDrill} />}
      {drill && (practiceScore !== null ?
        <section className="training-screen page-stack">
          <h1 className="page-title">ผลการทบทวน</h1>
          {drill==="assessment" ? <p>ทบทวนครบ 7 ขั้นตอนพร้อมคำใบ้แล้ว</p> : <p className="score-number">{practiceScore} / 100</p>}
          <p>การทบทวนรอบนี้ไม่เก็บคะแนนในประวัติ</p>
          <button className="primary-button" onClick={()=>setPracticeScore(null)}>ลองอีกครั้ง</button>
          <button className="secondary-button" onClick={()=>{setDrill(null);setPracticeScore(null);setMissionMenu(true)}}>เลือกภารกิจอื่น</button>
        </section> :
        drill==="assessment" ? <SequenceGame practice situation={scenario.title} onCompleteStep={score=>setPracticeScore(score)}/> :
        drill==="call1669" ? <EmergencyCallSimulation practice scenario={scenario} onCompleteStep={score=>setPracticeScore(score)}/> :
        <CPRGame practice active={!exitConfirmation} onCompleteStep={score=>setPracticeScore(score)}/>
      )}
      {standaloneAED && <div hidden={activeTab !== 'mission' || missionMenu}><AEDPractice active={activeTab === 'mission' && !missionMenu && !exitConfirmation} onClose={() => { setStandaloneAED(false); setMissionMenu(true); }} /></div>}
      {startTimeMs > 0 && (
        <div key={attemptKey} hidden={activeTab !== "mission" || standaloneAED || drill !== null || missionMenu}>
          {missionPhase === "scene" && <Incident scenario={scenario}
            active={focusMode && !drill && !standaloneAED && !exitConfirmation}
            onDone={report=>{
              setSceneReport(report);
              recordEvent(report.relay==="caller"?"เพื่อนช่วยโทรแจ้งเหตุ":"เพื่อนช่วยไปเอา AED",true);
              setMissionPhase("call1669");
            }}/>}
          {missionPhase === "opening" && (
            <div className="page-stack training-screen">
              <header>
                <IncidentPicture scenario={scenario}/>
                <div className="scene-locations" role="group" aria-label="เลือกสถานที่ฝึก">
                  {SCENARIO_VARIANTS.map((item,i)=><button key={item.id} aria-pressed={locationIndex===i} onClick={()=>setLocationIndex(i)}>{item.setting}</button>)}
                </div>
                <p className="protocol-code">สถานการณ์จำลอง</p>
                <h1 className="page-title">{scenario.title}</h1>
                <p className="lead mt-3">
                  {scenario.opening}
                </p>
              </header>
              <p className="caption">
                ประเมินเหตุ · แจ้ง 1669 · ฝึกจังหวะ · ทบทวนลำดับ
              </p>
              <SimulationNotice />
              <button
                className="primary-button self-start"
                onClick={() => {
                  setStartTimeMs(Date.now());
                  actualTimeline.current = [{ timestamp: '00:00', title: 'เริ่มสถานการณ์จำลอง', isSuccess: true }];
                  setMissionPhase("scene");
                }}
              >
                เข้าสู่เหตุการณ์
                <ArrowRight size={20} />
              </button>
            </div>
          )}

          {/* Phase 2: Sequence Game */}
          {missionPhase === "sequence" && (
            <SequenceGame situation="ทบทวนลำดับการช่วยเหลือ" onCompleteStep={handleSequenceComplete} />
          )}

          {/* Phase 3: Emergency 1669 Call Simulation */}
          {missionPhase === "call1669" && (
            <EmergencyCallSimulation
              scenario={scenario}
              relay={sceneReport?.relay}
              onCompleteStep={handleCallComplete}
            />
          )}

          {/* Phase 4: CPR Rhythm Game */}
          {missionPhase === "cpr" && (
            <CPRGame onCompleteStep={handleCprComplete} active={activeTab === 'mission' && !missionMenu && !standaloneAED && !drill && !exitConfirmation} />
          )}

          {/* Phase 6: After Action Review (AAR) */}
          {missionPhase === "debrief" && currentResult && (
            <>
              <AfterActionReview
                sceneNotes={sceneReport?.retries.map(i=>ROTC_CPR_STEPS[i].feedback)}
                result={currentResult}
                onRetryMission={handleStartMission}
                onGoHome={() => setActiveTab("home")}
                onLearn={(topic) => { setLearningTopic(topic ?? null); setActiveTab("learn"); }}
                syncMessage={queueWarning || (currentResult.playerId === playerId ? onlineSync.status.message : '')}
                pendingCount={currentResult.playerId === playerId ? onlineSync.pendingCount : 0}
                onRetrySync={onlineSync.retry}
              />
              {offerPostMissionSurvey && <PostMissionSurvey isLoggedIn={Boolean(player)} onLogin={() => setIsPlayerOpen(true)} />}
            </>
          )}
        </div>
      )}

      {/* About Modal */}
      <AppDialog open={exitConfirmation} onClose={() => setExitConfirmation(false)} title="ออกจากการฝึก?">
        <div className="dialog-body page-stack"><p>{standaloneAED || drill ? 'โหมดทบทวนไม่บันทึกคะแนน เมื่อกลับเข้ามาจะเริ่มใหม่' : 'กลับมาฝึกต่อได้ในแท็บนี้ หากปิดหรือโหลดหน้าใหม่จะต้องเริ่มอีกครั้ง'}</p><button className="primary-button" onClick={() => setExitConfirmation(false)}>ฝึกต่อ</button><button className="secondary-button" onClick={() => { setExitConfirmation(false); setDrill(null); setPracticeScore(null); setStandaloneAED(false); setActiveTab('home'); }}>กลับหน้าแรก</button></div>
      </AppDialog>
      <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
      <PlayerModal
        open={isPlayerOpen}
        onClose={() => setIsPlayerOpen(false)}
        player={player}
        onPlayerChange={(nextPlayer) => {
          setPlayer(nextPlayer);
        }}
      />
    </MobileContainer>
  );
}
