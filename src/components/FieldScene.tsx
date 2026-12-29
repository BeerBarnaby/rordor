import Image from "next/image";

export function FieldScene() {
  return <div className="field-scene" aria-hidden="true" style={{backgroundImage:"url(/images/training/training-ground.webp)"}}>
    <Image src="/images/training/prom-companion-home-v1.png" alt="" width={320} height={480} loading="eager"/>
  </div>
}
