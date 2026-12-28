import Image from 'next/image';

export function FieldScene() {
  return <div className="field-scene" aria-hidden="true">
    <svg viewBox="0 0 540 360" preserveAspectRatio="xMidYMax slice">
      <circle cx="356" cy="130" r="96" fill="#ffdb8f"/>
      <path d="M0 224L125 148 166 171 264 119 354 201 464 146 540 183V360H0" fill="#adc3a9"/>
      <path d="M0 224L72 201 164 214 257 171 358 209 540 161V360H0" fill="#739580"/>
      <path d="M0 247Q250 209 540 238V360H0" fill="#c8cf8d"/>
      <path d="M0 306Q195 247 540 271V360H0" fill="#e9c38b"/>
      <path d="M0 328Q188 259 540 286M0 356Q182 270 540 299" fill="none" stroke="#fff1ca" strokeWidth="3"/>
      {[44,109,174].map(x=><g key={x} transform={'translate('+x+' 199)'}><path fill="#f6e7c7" d="M0 0H65V39H0Z"/><path fill="#435f53" d="M-5 0L7 -17H58L70 0Z"/><path fill="#637268" d="M8 10H21V26H8ZM28 10H40V39H28ZM47 10H59V26H47Z"/></g>)}
      <path stroke="#334f44" strokeWidth="3" d="M123 247V71"/>
      <g className="field-flag"><path fill="#bc4136" d="M124 74h82v48h-82z"/><path fill="white" d="M124 82h82v32h-82z"/><path fill="#293955" d="M124 90h82v16h-82z"/></g>
      {[36,245,468,515].map((x,i)=><g key={x} transform={'translate('+x+' '+(243+i*4)+')'}><path stroke="#594e36" strokeWidth="8" d="M0 0V-75"/><ellipse cy="-76" rx="29" ry={42+i*6} fill="#355f48"/><ellipse cx="-10" cy="-89" rx="24" ry="33" fill="#558365"/></g>)}
      <ellipse cx="349" cy="339" rx="88" ry="9" fill="#775936" opacity=".23"/>
    </svg>
    <Image src="/images/training/prom-companion-home-v1.png" alt="" width={320} height={480} loading="eager"/>
  </div>
}