import type { OpticalElement } from '../types';

export type Point = { x: number; y: number };
export type Axis = keyof Point;

export function boxSelection(elements: OpticalElement[], start: Point, end: Point, base: string[]) {
  const x = Math.min(start.x,end.x), y = Math.min(start.y,end.y);
  const width = Math.abs(start.x-end.x), height = Math.abs(start.y-end.y);
  const hits = elements.filter(el=>el.x>=x && el.x<=x+width && el.y>=y && el.y<=y+height);
  const groups = new Set(hits.map(el=>el.group).filter(Boolean));
  const selected = new Set([...base,...hits.map(el=>el.id)]);
  for (const el of elements) if (el.group && groups.has(el.group)) selected.add(el.id);
  return {x,y,width,height,ids:[...selected]};
}

export function toggleSelection(elements: OpticalElement[], ids: string[], id: string) {
  const group = elements.find(el=>el.id===id)?.group;
  const batch = elements.filter(el=>el.id===id || (group && el.group===group)).map(el=>el.id);
  return ids.includes(id) ? ids.filter(i=>!batch.includes(i)) :
    [...ids,...batch.filter(i=>i!==id),id];
}

// A group moves as one unit. Its center is the midpoint between its outermost centers.
export function arrange(elements: OpticalElement[], ids: string[], axis: Axis, distribute: boolean) {
  const units = new Map<string,OpticalElement[]>();
  for (const el of elements) {
    if (!ids.includes(el.id)) continue;
    if (el.locked) return elements;
    const key = el.group ? 'group:'+el.group : 'id:'+el.id;
    if (!units.has(key)) units.set(key,[]);
    units.get(key)!.push(el);
  }
  const sorted = [...units.values()].map(parts=>{
    const coords=parts.map(el=>el[axis]);
    return {parts,center:(Math.min(...coords)+Math.max(...coords))/2};
  }).sort((a,b)=>a.center-b.center);
  if (sorted.length < (distribute ? 3 : 2)) return elements;
  const first=sorted[0].center, last=sorted.at(-1)!.center;
  const anchor=sorted.find(unit=>unit.parts.some(el=>el.id===ids.at(-1)))!;
  const offsets=new Map<string,number>();
  sorted.forEach(({parts,center},i)=>{
    const target=distribute ? first+(last-first)*i/(sorted.length-1) : anchor.center;
    for (const el of parts) offsets.set(el.id,target-center);
  });
  return elements.map(el=>{
    const offset=offsets.get(el.id);
    return offset ? {...el,[axis]:el[axis]+offset} : el;
  });
}
