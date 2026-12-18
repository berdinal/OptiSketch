import type { OpticalElement, BeamRole } from '../types';
import { source } from './optics';
import type { Segment } from './rayTracing';

const colors:Record<BeamRole,string> = {
  Illumination:'#ad5609', Object:'#007b80', Reference:'#6645b3'
};

// A schematic is a drawing. Connections stay attached even through folds and double passes.
export function linkedPaths(elements:OpticalElement[]):Segment[] {
  const parts=new Map(elements.map(e=>[e.id,e]));
  const paths: Segment[]=[];
  for(const a of elements) {
    for(const {to,role} of a.links??[]) {
      const b=parts.get(to);
      if(!b || b===a || !colors[role]) continue;
      paths.push({...source(a),q:null,indicators:false,role,route:[a], hit:b,kind:'direct',
        x1:a.x,y1:a.y,x2:b.x,y2:b.y,color:colors[role],opacity:1,width:3.6,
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
