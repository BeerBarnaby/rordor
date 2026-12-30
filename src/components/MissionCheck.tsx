"use client";
import {useState} from "react";

const items=[
  {q:"ก่อนเข้าไปช่วยเพื่อนที่ล้ม ควรทำอะไรก่อน", choices:["ตรวจความปลอดภัยของพื้นที่","เข้าไปหาเพื่อนทันที","รอให้เพื่อนคนอื่นตัดสินใจ"],correct:0},
  {q:"ในประเทศไทย โทรแจ้งเหตุเจ็บป่วยฉุกเฉินที่หมายเลขใด", choices:["191","1669","199"],correct:1},
  {q:"แบบฝึก CPR ผู้ใหญ่ใช้จังหวะกี่ครั้งต่อนาที", choices:["60–80","80–90","100–120"],correct:2}
];

export function MissionCheck({before=false,value,onResult}:{before?:boolean;value:number|null;onResult?:(score:number)=>void}){
  const [answers,setAnswers]=useState<number[]>([]);
  const index=answers.length;
  const item=items[index];
  const done=before ? value!==null : !item;
  const score=answers.filter((a,i)=>a===items[i].correct).length;
  return <details className="mission-check">
    <summary>เช็กความรู้{before?"ก่อน":"หลัง"}ฝึก · 3 ข้อ {done?"✓":"(เลือกทำ)"}</summary>
    <p className="caption">ไม่รวมในคะแนนภารกิจหรือ XP · เปรียบเทียบเฉพาะรอบนี้</p>
    {done ? before ? <p role="status">บันทึกคำตอบแล้ว ลองทำอีกครั้งหลังจบภารกิจ</p> :
      <div role="status"><strong>ก่อนฝึก {value}/3 · หลังฝึก {score}/3</strong>
      {items.map((entry,i)=><p key={entry.q}>{answers[i]===entry.correct?"ตอบถูก":"ทบทวน"} · {entry.q} — {entry.choices[entry.correct]}</p>)}</div> :
      <fieldset><legend aria-live="polite">{index+1}/3 · {item.q}</legend>
      {item.choices.map((_,i)=>{
        const choice=before?i:(i+index+1)%item.choices.length;
        return <button type="button" key={i} onClick={()=>{
          setAnswers([...answers,choice]);
          if(index===items.length-1)onResult?.(score+Number(choice===item.correct));
        }}>{item.choices[choice]}</button>
      })}</fieldset>}
  </details>
}
