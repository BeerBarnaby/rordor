"use client";
import {usePart} from "@/lib/missionDraft";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowRight, MapPin, Volume2, VolumeX } from "lucide-react";
import { ROTC_CPR_STEPS } from "@/data/rotcProtocol";
import type { ScenarioVariant } from "@/types";

const photos: Record<string,string> = {
  SCENARIO_ROTC_FIELD: "field",
  SCENARIO_ROTC_BUILDING: "school",
  SCENARIO_ROTC_ACTIVITY: "court",
};

export function IncidentPicture({scenario, step}:{scenario:ScenarioVariant;step?:number}) {
  return <figure className="incident-art">
    <Image src={'/images/training/incident-'+(photos[scenario.id] ?? 'field')+'.webp'}
      alt={'เพื่อนนอนนิ่งอยู่บนพื้น มีเพื่อนอีกคนยืนอยู่ใกล้ ๆ ที่'+scenario.setting}
      width={1440} height={640} sizes="(max-width: 820px) 100vw, 740px" loading="eager" unoptimized />
    {step!==undefined && step<4 && <span aria-hidden="true" className="incident-target" data-step={step} data-field={scenario.id==="SCENARIO_ROTC_FIELD"}/>}
    <figcaption><MapPin size={15} aria-hidden/>{scenario.setting}</figcaption>
  </figure>;
}

export type Relay = "caller" | "runner";
export type SceneReport = { relay: Relay; retries: number[] };
type Option = {text:string; correction?:string; relay?:Relay};
const cards: {question:string; context:string; options:Option[]}[] = [
  {question:"ก่อนเข้าไปหาเพื่อน คุณจะทำอะไร?",
    context:"",
    options:[
      {text:"วิ่งตรงเข้าไปทันที",correction:"คุณยังไม่รู้ว่าบริเวณนั้นมีอันตรายหรือเปล่า"},
      {text:"มองรอบตัวและตรวจจุดที่เพื่อนล้ม"},
      {text:"รอให้เพื่อนคนอื่นตัดสินใจ",correction:"ยังไม่มีใครตรวจพื้นที่ ลองเริ่มจากสิ่งที่คุณทำได้ตรงนี้"}
    ]},
  {question:"จะรู้ได้อย่างไรว่าเพื่อนตอบสนองไหม?",
    context:"คุณตรวจรอบจุดเกิดเหตุแล้ว พื้นที่ปลอดภัย แต่เพื่อนยังนอนนิ่ง",
    options:[
      {text:"เรียกเพื่อนเสียงดังพร้อมแตะไหล่"},
      {text:"มองจากตรงนี้แล้วรอให้เขาขยับ",correction:"เพื่อนนอนนิ่ง คุณยังไม่ได้ตรวจการตอบสนอง"},
      {text:"พยุงเพื่อนให้ลุกขึ้นนั่ง",correction:"ยังไม่ทราบอาการ การย้ายตัวโดยไม่จำเป็นอาจทำให้บาดเจ็บเพิ่ม"}
    ]},
  {question:"เพื่อนอีกคนถามว่า “ให้เราช่วยอะไร?”",
    context:"คุณเรียกและแตะไหล่แล้ว เพื่อนไม่ตอบสนอง",
    options:[
      {text:"“ไปเอา AED มา เดี๋ยวเราโทร 1669 เปิดลำโพงเอง”",relay:"runner"},
      {text:"“รอดูก่อนสักพัก เผื่อเขาฟื้น”",correction:"ยังไม่มีใครแจ้งเหตุ ทีมช่วยเหลือจึงยังไม่ทราบว่าเกิดอะไรขึ้น"},
      {text:"“โทร 1669 เปิดลำโพง แล้วเรียกคนไปเอา AED ด้วย”",relay:"caller"}
    ]},
  {question:"ระหว่างที่กำลังต่อสาย คุณจะตรวจอะไร?",
    context:"",
    options:[
      {text:"รอให้เจ้าหน้าที่มาถึงก่อน",correction:"ทีมช่วยเหลือยังมาไม่ถึง คุณตรวจอาการต่อได้ทันที"},
      {text:"ดูการขยับของหน้าอก ไม่เกิน 10 วินาที"},
      {text:"ดูแค่ว่าเขาลืมตาหรือยัง",correction:"การลืมตาไม่ได้บอกว่าเพื่อนหายใจปกติหรือไม่"}
    ]}
];

export function Incident({scenario,onDone,active}:{
  scenario:ScenarioVariant; onDone:(report:SceneReport)=>void; active:boolean;
}) {
  const [savedIndex,setIndex]=usePart("index",0);
  const index=Number.isInteger(savedIndex) && savedIndex>=0 && savedIndex<=cards.length ? savedIndex : 0;
  const [failed,setFailed]=usePart<number[]>("failed",[]);
  const [feedback,setFeedback]=usePart("feedback","");
  const [relay,setRelay]=usePart<Relay>("relay","runner");
  const [speaking,setSpeaking]=useState(false);
  const [silent,setSilent]=useState(false);
  useEffect(()=>{
    if(!active)return;
    const hide=()=>{if(document.hidden)window.speechSynthesis?.cancel()};
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);window.speechSynthesis?.cancel()};
  },[active]);
  const card=cards[index];
  const line=index===0 ? "เพื่อนล้มลงที่"+scenario.setting+" อีกคนหันมามองคุณ" : card?.context || (relay==="runner" ? "คุณขอให้เพื่อนไปเอา AED แล้วกดโทร 1669 เปิดลำโพง" : "เพื่อนกดโทร 1669 เปิดลำโพง และเรียกคนไปเอา AED ให้แล้ว");
  const voiceLine=feedback || (card ? line+" "+card.question : "เพื่อนไม่ตอบสนองและไม่หายใจตามปกติ");
  function stop(){
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }
  function listen(){
    if(speaking){stop();return}
    if(!window.speechSynthesis || !window.SpeechSynthesisUtterance){setSilent(true);return}
    const speech=new SpeechSynthesisUtterance(voiceLine);
    speech.lang="th-TH";
    speech.onend=()=>setSpeaking(false);
    speech.onerror=e=>{setSpeaking(false);if(!["canceled","interrupted"].includes(e.error))setSilent(true)};
    setSpeaking(true);
    window.speechSynthesis.speak(speech);
  }
  function choose(option:Option){
    if(!active)return;
    stop();
    if(option.correction){
      setFeedback(option.correction+" "+ROTC_CPR_STEPS[index].feedback);window.scrollTo(0,0);
      setFailed(prev=>prev.includes(index)?prev:[...prev,index]);
      return;
    }
    if(option.relay)setRelay(option.relay);
    setFeedback("");
    setIndex(index+1);
    window.scrollTo(0,0);
  }
  return <section className="incident">
    <div className="incident-top">
      <span>จำลองเหตุการณ์ · ไม่คิดคะแนน</span>
      <button onClick={listen} aria-pressed={speaking}>{speaking?<VolumeX size={18}/>:<Volume2 size={18}/>} {speaking?"หยุดเสียง":"ฟังสถานการณ์"}</button>
    </div>
    {silent && <p role="status">เครื่องนี้เล่นเสียงไม่ได้ อ่านสถานการณ์ด้านล่างได้เลย</p>}
    <IncidentPicture scenario={scenario} step={index}/>
    <div className="incident-meter" aria-label="ความคืบหน้าของฉาก">{cards.map((c,i)=><span key={c.question} data-lit={i<=index}/>)}</div>
    {card ? <div className="incident-step" key={index} >
      <div aria-live="polite" aria-atomic="true"><div className="coach-line" data-hint={Boolean(feedback)}><Image src="/images/training/prom-companion-home-v1.png" alt="" width={44} height={66}/><p>{line}</p></div><h1>{card.question}</h1></div>
      {feedback && <aside role="alert"><strong>ลองตัดสินใจอีกครั้ง</strong><p>{feedback}</p></aside>}
      <div className="incident-actions">{card.options.map((option,k)=>
        <button key={option.text} onClick={()=>choose(option)}><span>{k+1}</span>{option.text}</button>
      )}</div>
    </div> : <div className="incident-step" aria-live="polite">
      <p>{relay==="runner"?"คุณเปิดลำโพงอยู่ เพื่อนกำลังไปเอา AED":"เพื่อนเปิดลำโพงให้คุณคุยกับเจ้าหน้าที่"}</p>
      <h1>เพื่อนไม่ตอบสนองและไม่หายใจปกติ</h1>
      <p>เริ่ม CPR ทันทีและทำตามคำแนะนำของเจ้าหน้าที่ ไม่ต้องรอให้คุยจบ</p>
      <aside>ต่อไปเป็นการย้อนฝึกบทสนทนาแยกจากการลงมือช่วย ไม่มีการโทรออกจริง</aside>
      <button className="primary-button" onClick={()=>{stop();onDone({relay,retries:failed})}}>ฝึกคุยกับ 1669 <ArrowRight size={18}/></button>
    </div>}
  </section>
}
