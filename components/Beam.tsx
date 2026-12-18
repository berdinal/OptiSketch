import React from 'react';
import { Segment } from '../utils/rayTracing';
import { radius } from '../utils/optics';

export const dash = (index: number) => [undefined,'12 5','3 5','12 4 3 4'][index%4];

export const strokeColor = (b:Segment) => b.kind==='scatter' ? '#0c94bc' : b.color;
export const pattern = (b:Segment,index?:number) => b.kind==='scatter' ? '6 3' :
  b.kind==='cone' ? '2 4' : index===undefined ? undefined : dash(index);

export function Fans({beams,mono=false}:{beams:Segment[];mono?:boolean}) {
  // Shade only rays sharing an origin and destination plane. Do not bridge a stop.
  const groups = new Map<string,Segment[]>();
  for (const b of beams) {
    if (b.kind==='direct' || !b.hit || b.route.at(-1)?.type==='STOP') continue;
    const key=JSON.stringify([b.kind,b.hit.id,...b.route.map(o=>o.id)]);
    const group=groups.get(key)??[];
    group.push(b);
    groups.set(key,group);
  }
  return <>{[...groups.values()].map((group,i)=>{
    const a=group[0], b=group.at(-1)!;
    if (group.length<2 || Math.hypot(a.x1-b.x1,a.y1-b.y1)>0.001) return null;
    return <polygon key={i} points={[a.x1,a.y1,a.x2,a.y2,b.x2,b.y2].join(' ')}
      fill={mono?'black':strokeColor(a)} opacity=".14"/>;
  })}</>;
}

export function Beam({b, channel, print}: {b:Segment; channel?:number; print?:boolean}) {
  const length = Math.hypot(b.x2-b.x1,b.y2-b.y1);
  const angle = Math.atan2(b.y2-b.y1,b.x2-b.x1)*180/Math.PI;
  const color = channel === undefined ? strokeColor(b) : '#151515';
  const [s,t,r] = b.stokes;
  const orientation = Math.atan2(t,s)*90/Math.PI;
  const ellipticity = Math.tan(Math.asin(Math.min(1,Math.abs(r)))/2);
  const samples = b.q ? Array.from({length:65},(_,i) => i*length/64) : [];
  return <>
    {b.role && b.route[0].type==='BEAMSPLITTER' &&
      <line x1={b.route[0].x} y1={b.route[0].y} x2={b.x1} y2={b.y1} stroke={color} strokeWidth={b.width}/>}
    {b.role && b.hit?.type==='BEAMSPLITTER' &&
      <line x1={b.hit.x} y1={b.hit.y} x2={b.x2} y2={b.y2} stroke={color} strokeWidth={b.width}/>}
    <g transform={`translate(${b.x1} ${b.y1}) rotate(${angle})`} stroke={color}
    opacity={Math.max(b.visibility,Math.sqrt(b.opacity)) * (b.kind==="cone" ? 0.6 : 1)} fill="none">
    {b.q && <polygon fill={color} fillOpacity=".14" strokeWidth=".8" points={[
      ...samples.map(x => x+','+radius(b,x)),
      ...samples.reverse().map(x => x+','+-radius(b,x))
    ].join(' ')}/>}
    <line x2={length} strokeWidth={print ? Math.max(2.5,b.width) : b.width}
      strokeDasharray={pattern(b,channel)}/>
    {b.role && length>64 && <path transform={`translate(${length*(b.role==='Reference' ? .4 : .61)} 0)`} d="M-7 -5.5L8 0L-7 5.5Z" stroke="none" fill={color}/>}
    {b.indicators && length>65 && <g transform={`translate(${length/2} -16) rotate(${orientation})`} strokeWidth="2">
      {ellipticity<.01 ? <path d="M-9 0H9M5 -3L9 0L5 3M-5 -3L-9 0L-5 3"/>
        : <ellipse rx="9" ry={9*ellipticity}/>}
    </g>}
  </g></>;
}
