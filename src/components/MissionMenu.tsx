import Image from "next/image";
import { ArrowRight, ChevronRight, PhoneCall, HeartPulse, ListOrdered } from "lucide-react";

const drills = [
  { id: "assessment", title: "ลำดับการช่วยเหลือ", Icon: ListOrdered },
  { id: "call1669", title: "แจ้งเหตุ 1669", Icon: PhoneCall },
  { id: "cpr", title: "จังหวะ CPR", Icon: HeartPulse },
] as const;

export function MissionMenu({ continuing, onMain, onAED, onDrill }: {
  continuing: boolean;
  onMain: () => void;
  onAED: () => void;
  onDrill: (id: typeof drills[number]["id"]) => void;
}) {
  return <section className="mission-menu">
    <h1 className="page-title">เลือกภารกิจ</h1>
    <div className="mission-choice-grid">
      <section className="mission-choice mission-choice-main" aria-labelledby="core-mission-title">
        <Image className="mission-art" src="/images/training/lesson-assessment-v1.png" width={1586} height={992} sizes="(min-width: 768px) 360px, 82vw" alt=""/>
        <div className="mission-info">
          <span>{continuing ? "ฝึกค้างไว้" : "ภารกิจหลัก · ประมาณ 5 นาที"}</span>
          <h2 id="core-mission-title">ช่วยเพื่อนหมดสติ</h2>
          <p>ประเมินเหตุ โทรแจ้ง 1669 ฝึกจังหวะ CPR แล้วทบทวนลำดับการช่วยเหลือ</p>
        </div>
        <button className="primary-button" onClick={onMain}>{continuing ? "ฝึกต่อ" : "เริ่มฝึก"}<ArrowRight size={19} aria-hidden/></button>
      </section>
      <section className="mission-choice mission-choice-extra" aria-labelledby="aed-mission-title">
        <Image className="mission-art" src="/images/training/prom-aed-clear-v1.png" width={1536} height={1024} sizes="(min-width: 768px) 360px, 82vw" alt=""/>
        <div className="mission-info">
          <span>ภารกิจเสริม · ไม่เพิ่ม XP</span>
          <h2 id="aed-mission-title">ใช้เครื่อง AED</h2>
          <p>ฝึกเปิดเครื่องและติดแผ่น ลองทำตามคำสั่งทั้งกรณีที่เครื่องแนะนำให้ช็อกและไม่ช็อก</p>
        </div>
        <button className="secondary-button" onClick={onAED}>ฝึกใช้ AED<ArrowRight size={19} aria-hidden/></button>
      </section>
    </div>
    <section className="drill-list">
      <h2>ฝึกเฉพาะทักษะ</h2>
      <p>เลือกทบทวนทีละเรื่องโดยไม่เก็บคะแนน</p>
      <div>{drills.map(({id,title,Icon})=><button key={id} onClick={()=>onDrill(id)}>
        <Icon size={21} aria-hidden/>{title}<ChevronRight size={18} aria-hidden/>
      </button>)}</div>
    </section>
    <p className="mission-menu-note">ระบบจำลองไม่มีการโทรออกจริง และไม่ทดแทนการฝึกภาคปฏิบัติ</p>
  </section>
}
