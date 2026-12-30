"use client";
import {usePart} from "@/lib/missionDraft";
import { useEffect, useState } from "react";
import { ArrowRight, CircleAlert, CircleCheck, CircleX, RotateCcw } from "lucide-react";
import { getEmergencyCallFields } from "@/data/scenarios";
import { AnswerOption, FeedbackPanel } from "@/components/TrainingUI";
import { ScenarioVariant } from "@/types";

type AnswerState = "correct" | "incomplete" | "incorrect";

function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapWith = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapWith]] = [next[swapWith], next[index]];
  }
  return next;
}

export function EmergencyCallSimulation({
  onCompleteStep,
  scenario, practice, relay,
}: {
  practice?: boolean;
  relay?: "caller" | "runner";
  onCompleteStep: (score: number, mistakes: string[]) => void;
  scenario: ScenarioVariant;
}) {
  const [voiceError,setVoiceError]=useState(false);

  const [dial,setDial]=usePart("dial","");
  const [connected,setConnected]=usePart("connected",false);
  const [dialError,setDialError]=useState(false);
  const [fields] = useState(() =>
    getEmergencyCallFields(scenario).map((field) => ({
      ...field,
      options: shuffle(field.options),
    })),
  );
  const [savedIndex, setIndex] = usePart("index",0);
  const index=Number.isInteger(savedIndex) && fields[savedIndex] ? savedIndex : 0;
  const [answers, setAnswers] = usePart<
    Record<string, { optionId: string; state: AnswerState; feedback: string }>
  >("answers",{});
  const [firstAnswers, setFirstAnswers] = usePart<
    Record<string, { state: AnswerState; feedback: string }>
  >("firstAnswers",{});
  const [finished, setFinished] = usePart("finished",false);
  const field = fields[index];
  const answer = answers[field.id];
  useEffect(()=>()=>{ window.speechSynthesis?.cancel() },[index,answer]);
  const correctCount = Object.values(firstAnswers).filter((a) => a.state === "correct").length;
  const score = Math.round(
    (Object.values(firstAnswers).reduce(
      (sum, item) => sum + (item.state === "correct" ? 1 : item.state === "incomplete" ? 0.5 : 0),
      0,
    ) /
      fields.length) *
      100,
  );
  const mistakes = fields
    .filter((item) => firstAnswers[item.id]?.state !== "correct")
    .map((item) => `การแจ้ง${item.label}: ${firstAnswers[item.id]?.feedback}`);

  function chooseAnswer(option: (typeof field.options)[number]) {
    const state: AnswerState = option.isCorrect
      ? "correct"
      : option.status ?? "incorrect";
    window.scrollTo({top:0,behavior:"instant"});
    setAnswers((previous) => ({
      ...previous,
      [field.id]: { optionId: option.id, state, feedback: option.feedback },
    }));
    setFirstAnswers((previous) =>
      previous[field.id]
        ? previous
        : { ...previous, [field.id]: { state, feedback: option.feedback } },
    );
  }
  if(!connected && relay!=="caller") return <section className="field-phone">
    <p>โทรศัพท์จำลอง · ไม่มีการโทรจริง</p>
    {relay==="runner" && <p>ย้อนฝึกโทรขณะที่เพื่อนไปเอา AED</p>}
    <h1 className="page-title">แจ้งเหตุ 1669</h1>
    <output aria-label="หมายเลขที่กด" aria-live="polite">{dial || "– – – –"}</output>
    <div>{["1","2","3","4","5","6","7","8","9","ล้าง","0","ลบ"].map(k=>
      <button key={k} onClick={()=>{setDialError(false);setDial(k==="ล้าง"?"":k==="ลบ"?dial.slice(0,-1):(dial+k).slice(0,4))}}>{k}</button>
    )}</div>
    {dialError && <p role="alert">หมายเลขไม่ถูกต้อง ลองกด 1669 อีกครั้ง</p>}
    <button className="primary-button" onClick={()=>{if(dial==="1669"){setConnected(true);window.scrollTo(0,0)}else {setDial("");setDialError(true)}}}>เริ่มสนทนาจำลอง</button>
  </section>
  return (
    <div className="page-stack training-screen call-training">
      <header>
        <div className="training-title-row"><h1 className="page-title">แจ้งเหตุ 1669</h1><span>{finished ? "สรุปผล" : "คำถาม "+(index+1)+"/"+fields.length}</span></div>
        <p className="caption mt-2">{relay==="caller"?"เพื่อนต่อสายให้แล้ว · คุยผ่านลำโพงจำลอง":"สายจำลอง ไม่มีการโทรจริง"}</p>
      </header>
      {!finished ? (
        <>
          {index === 0 && <aside className="call-context"><strong>{scenario.title}</strong><span>{scenario.locationAnswer.replace(/ครับ$/, '')}</span></aside>}
          {index > 0 && <details className="reference-details call-history"><summary>บทสนทนาก่อนหน้า ({index})</summary>{fields.slice(0, index).map(item => <div className="call-history-pair" key={item.id}><p><strong>เจ้าหน้าที่:</strong> {item.question.replace(/^เจ้าหน้าที่ 1669: /, '').replaceAll('"', '')}</p><p><strong>คุณ:</strong> {item.options.find(option => option.id === answers[item.id]?.optionId)?.text}</p></div>)}</details>}
          <p className="call-connected"><span aria-hidden="true"/> กำลังสนทนา · สายจำลอง</p>
          <div key={field.id} className="conversation-prompt call-bubble">
            <p className="operator-label">เจ้าหน้าที่ 1669</p>
            <button className="secondary-button" onClick={()=>{
              if(!("speechSynthesis" in window)){setVoiceError(true);return}
              window.speechSynthesis.cancel();
              const line=new SpeechSynthesisUtterance(field.question);
              line.lang="th-TH";line.onerror=e=>{if(e.error!=="canceled"&&e.error!=="interrupted")setVoiceError(true)};
              window.speechSynthesis.speak(line);
            }}>ฟังคำถาม</button>
            {voiceError && <p role="status">เครื่องนี้เล่นเสียงไม่ได้ อ่านคำถามด้านล่างได้เลย</p>}
            <blockquote>
              {field.question
                .replace(/^เจ้าหน้าที่ 1669: /, "")
                .replaceAll('"', "")}
            </blockquote>
          </div>
          {!answer && <section>
            <p className="caption mb-3">เลือกคำตอบที่ให้ข้อมูลชัดเจนที่สุด</p>
            <div className="space-y-3">
              {field.options.map((option) => (
                <AnswerOption
                  key={option.id}
                  state="default"
                  onClick={() => chooseAnswer(option)}
                >
                  {option.text}
                </AnswerOption>
              ))}
            </div>
          </section>}
          {answer && (
            <div key={`${field.id}-${answer.optionId}`} className="page-stack call-answer-feedback">
              <div className="call-user-bubble"><p className="caption">คุณตอบ</p><p>{field.options.find(option => option.id === answer.optionId)?.text}</p></div>
              <FeedbackPanel state={answer.state}>
                {answer.feedback}
              </FeedbackPanel>
              {answer.state === "correct" ? (
                <button
                  className="primary-button"
                  onClick={() => {
                    window.scrollTo({ top: 0, behavior: 'instant' });
                    if (index < fields.length - 1) setIndex(index + 1);
                    else setFinished(true);
                  }}
                >
                  {index === fields.length - 1 ? "ดูสรุปการแจ้งเหตุ" : "ไปคำถามถัดไป"}
                  <ArrowRight size={20} />
                </button>
              ) : (
                <button
                  className="secondary-button"
                  onClick={() =>
                    setAnswers((previous) => {
                      const next = { ...previous };
                      delete next[field.id];
                      return next;
                    })
                  }
                >
                  <RotateCcw size={18} /> แก้คำตอบ
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <section>
            <h2 className="section-title">
              แจ้งครบตั้งแต่ครั้งแรก {correctCount} / {fields.length}{" "}
              รายการ
            </h2>
            <details className="reference-details">
              <summary>ดูรายการที่แจ้งครบและจุดที่ควรทบทวน</summary>
              <ul>
                {fields.map((f) => (
                  <li key={f.id} className="resource-row">
                    {firstAnswers[f.id]?.state === "correct" ? (
                      <CircleCheck className="text-[var(--color-success)]" />
                    ) : firstAnswers[f.id]?.state === "incomplete" ? (
                      <CircleAlert className="text-[var(--color-warning)]" />
                    ) : (
                      <CircleX className="text-[var(--color-error)]" />
                    )}
                    <span>{f.label}</span>
                    <span className="caption !flex-none">
                      {firstAnswers[f.id]?.state === "correct"
                        ? "ครบถ้วน"
                        : firstAnswers[f.id]?.state === "incomplete"
                          ? "ยังขาดข้อมูล"
                          : "ควรทบทวน"}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          </section>
          <button
            className="primary-button self-start"
            onClick={() => onCompleteStep(score, mistakes)}
          >
            {practice ? "ดูผลการทบทวน" : "ไปฝึกจังหวะ CPR"}
            <ArrowRight size={20} />
          </button>
        </>
      )}
    </div>
  );
}
