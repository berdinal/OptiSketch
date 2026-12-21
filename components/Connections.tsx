import React from 'react';
import { X } from 'lucide-react';
import { OpticalElement } from '../types';
import { COMPONENT_CONFIG } from '../constants';
import { beamColor, connectBeam, sequenceBeams } from '../utils/paths';

export function Connections({element,elements,update}:{
  element:OpticalElement; elements:OpticalElement[];
  update:(links:OpticalElement['links'])=>void
}) {
  const links = element.links ?? [];
  const beams = sequenceBeams(elements);
  const targets = elements.filter(e=>e.id!==element.id);
  const title = (e:OpticalElement) => e.label || COMPONENT_CONFIG[e.type].name;
  return <section className="space-y-2">
    <h3 className="font-semibold">Outgoing beams</h3>
    {links.map((link,i)=><div key={i} className="flex items-center gap-1">
      <select aria-label="Beam name" className="bg-transparent border rounded p-1 w-24"
        value={link.role} onChange={event=>{
          const beam = beams.find(item=>item.name===event.target.value);
          if (!beam || links.some(other=>other.to===link.to && other.role===beam.name)) return;
          update(links.map((other,j)=>i===j ? {...other,role:beam.name,color:beam.color} : other));
        }}>
        {beams.map(beam=><option key={beam.name}>{beam.name}</option>)}
      </select>
      <span className="truncate">→ {title(targets.find(e=>e.id===link.to)??element)}</span>
      <button title="Remove beam" className="ml-auto" onClick={()=>update(links.filter((_,j)=>j!==i))}><X size={14}/></button>
    </div>)}
    <select aria-label="Connect to component" className="bg-transparent w-full rounded border p-2" value=""
      onChange={event=>{
        const beam = links[0] ?? (beams[0] && {to:'',role:beams[0].name,color:beams[0].color});
        if (beam) update(connectBeam(element,event.target.value,beam.role,beamColor(beam)));
      }} disabled={!beams.length}>
      <option disabled value="">Connect to…</option>
      {targets.map(e=><option key={e.id} value={e.id}>{title(e)}</option>)}
    </select>
  </section>;
}
