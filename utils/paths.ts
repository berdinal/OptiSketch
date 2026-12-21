import type { OpticalElement, BeamRole, SequenceBeam, BeamLink } from '../types';
import { source } from './optics';
import type { Segment } from './rayTracing';

const legacyColors = new Map([
  ['Illumination', '#ad5609'], ['Object', '#007b80'], ['Reference', '#6645b3']
]);
export const defaultBeamColor = '#ad5609';
export const isBeamColor = (value: unknown) =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
export const beamColor = (link: BeamLink) => link.color ?? legacyColors.get(link.role) ?? defaultBeamColor;

export function sequenceBeams(elements: OpticalElement[]): SequenceBeam[] {
  const beams = new Map<string, SequenceBeam>();
  for (const part of elements) {
    for (const link of part.links ?? part.storedLinks ?? []) {
      if (!beams.has(link.role)) beams.set(link.role, { name: link.role, color: beamColor(link) });
    }
  }
  return [...beams.values()];
}

// A schematic is a drawing. Connections stay attached even through folds and double passes.
export function linkedPaths(elements:OpticalElement[]):Segment[] {
  const parts=new Map(elements.map(e=>[e.id,e]));
  const paths: Segment[]=[];
  for(const a of elements) {
    for (const link of a.links ?? []) {
      const b = parts.get(link.to);
      if (!b || b === a) continue;
      paths.push({...source(a),q:null,indicators:false,role:link.role,route:[a], hit:b,kind:'direct',
        x1:a.x,y1:a.y,x2:b.x,y2:b.y,color:beamColor(link),opacity:1,width:3.6,
        visibility:1,index:1});
    }
  }
  // Draw coincident beams side by side, including counter-propagating light.
  const groups=new Map<string,Segment[]>();
  for (const p of paths) {
    const key=JSON.stringify([p.route[0].id,p.hit!.id].sort());
    const group=groups.get(key)??[];
    group.push(p);
    groups.set(key,group);
  }
  for(const group of groups.values()) {
    const first=group[0];
    const angle=Math.atan2(first.y2-first.y1, first.x2-first.x1);
    group.forEach((p,i)=>{
      const offset=(i-(group.length-1)/2)*10;
      const dx=-offset*Math.sin(angle), dy=offset*Math.cos(angle);
      p.x1+=dx; p.y1+=dy; p.x2+=dx; p.y2+=dy;
    });
  }
  return paths;
}

// Only active links are consumed by the renderer and figure exporter.
export function switchPaths(elements: OpticalElement[], sequence:boolean): OpticalElement[] {
  return elements.map(({links,storedLinks,...part}) => {
    const paths = links ?? storedLinks;
    return sequence ? {...part,links:paths ?? []} :
      paths?.length ? {...part,storedLinks:paths} : part;
  });
}

export function connectBeam(from: OpticalElement, to:string, role:BeamRole, color?:string) {
  const links = from.links ?? [];
  if (from.locked || from.id===to || links.some(l=>l.to===to && l.role===role)) return links;
  return [...links,{to,role,...(color ? {color} : {})}];
}

// Convert chief-ray hits into directed edges and keep existing manual beams.
export function sequenceFromTrace(elements: OpticalElement[], trace: Segment[]) {
  const next = switchPaths(elements, true);
  const links = new Map(next.map(part => [part.id, [...part.links!]]));
  const names = new Set(sequenceBeams(next).map(beam => beam.name));
  const sources = new Map<string, SequenceBeam>();
  for (const ray of trace) {
    const source = ray.route[0];
    const from = ray.route.at(-1);
    const to = ray.hit;
    if (ray.kind !== 'direct' || !from || !to || from.id === to.id) continue;
    const outgoing = links.get(from.id);
    if (!outgoing || !links.has(to.id)) continue;
    let beam = sources.get(source.id);
    if (!beam) {
      const base = (source.label?.trim() || 'Laser').slice(0, 40);
      let name = base;
      for (let suffix = 2; names.has(name); suffix++) name = base + ' ' + suffix;
      beam = { name, color: isBeamColor(ray.color) ? ray.color : defaultBeamColor };
      sources.set(source.id, beam);
      names.add(name);
    }
    if (!outgoing.some(link => link.to === to.id && link.role === beam.name)) {
      outgoing.push({ to: to.id, role: beam.name, color: beam.color });
    }
  }
  return sources.size ? next.map(part => ({ ...part, links: links.get(part.id) })) : null;
}
